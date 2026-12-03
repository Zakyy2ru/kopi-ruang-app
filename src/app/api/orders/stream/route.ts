import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const encoder = new TextEncoder();
  let lastChecked = new Date(Date.now() - 10000); // Ambil 10 detik terakhir saat pertama terhubung
  let isClosed = false;
  let interval: ReturnType<typeof setInterval> | null = null;

  const cleanup = (controller?: ReadableStreamDefaultController) => {
    if (isClosed) return;
    isClosed = true;

    if (interval) {
      clearInterval(interval);
      interval = null;
    }

    if (controller) {
      try {
        controller.close();
      } catch {
        // Abaikan jika stream sudah ditutup lebih dulu oleh browser/runtime
      }
    }
  };

  const stream = new ReadableStream({
    start(controller) {
      const safeEnqueue = (chunk: string) => {
        if (isClosed || request.signal.aborted) {
          cleanup(controller);
          return false;
        }
        try {
          controller.enqueue(encoder.encode(chunk));
          return true;
        } catch {
          cleanup(controller);
          return false;
        }
      };

      const sendEvent = (data: unknown) => {
        safeEnqueue(`data: ${JSON.stringify(data)}\n\n`);
      };

      interval = setInterval(async () => {
        if (isClosed || request.signal.aborted) {
          cleanup(controller);
          return;
        }

        try {
          const newQrOrders = await prisma.order.findMany({
            where: {
              orderSource: 'QR_SELF_ORDER',
              createdAt: { gt: lastChecked },
            },
            include: {
              table: true,
              items: { include: { menu: { select: { name: true, imageUrl: true } } } },
            },
            orderBy: { createdAt: 'desc' },
          });

          // Cek ulang setelah query Prisma selesai apakah klien sudah terputus
          if (isClosed || request.signal.aborted) {
            cleanup(controller);
            return;
          }

          if (newQrOrders.length > 0) {
            lastChecked = new Date();
            sendEvent({ type: 'NEW_QR_ORDER', orders: newQrOrders });
          } else {
            // Keep-alive ping agar koneksi tidak putus
            safeEnqueue(': ping\n\n');
          }
        } catch (err) {
          if (!isClosed) {
            console.error('SSE Error:', err);
          }
        }
      }, 2500);

      request.signal.addEventListener('abort', () => {
        cleanup(controller);
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}