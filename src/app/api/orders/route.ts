import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { calculateTax, generateOrderCode } from '@/lib/formatters';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active') === 'true';

    const orders = await prisma.order.findMany({
      where: activeOnly
        ? { status: { in: ['NEW', 'PREPARING', 'READY'] } }
        : undefined,
      include: {
        table: true,
        items: {
          include: {
            menu: { select: { name: true, imageUrl: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error('GET /api/orders error:', error);
    return NextResponse.json({ error: 'Gagal memuat pesanan' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      customerName,
      tableNumber,
      orderType = 'DINE_IN',
      orderSource = 'QR_SELF_ORDER',
      paymentMethod = 'CASHIER_CASH',
      notes,
      items,
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Keranjang pesanan kosong' }, { status: 400 });
    }

    const subtotal = items.reduce(
      (sum: number, item: any) => sum + Number(item.unitPrice) * Number(item.quantity),
      0
    );
    const taxAmount = calculateTax(subtotal, 0.1);
    const totalAmount = subtotal + taxAmount;

    const menuIds = items.map((item: any) => Number(item.menuId));

    // Jalankan query pembacaan awal secara paralel untuk menghemat waktu koneksi cloud
    const [orderCount, tableRecord, activeShift, menuRecords] = await Promise.all([
      prisma.order.count(),
      tableNumber
        ? prisma.table.findUnique({
            where: { number: String(tableNumber).padStart(2, '0') },
          })
        : Promise.resolve(null),
      prisma.shift.findFirst({ where: { isOpen: true } }),
      prisma.menu.findMany({
        where: { id: { in: menuIds } },
        select: { id: true, name: true, stock: true, isAvailable: true },
      }),
    ]);

    const menuMap = new Map(menuRecords.map((m) => [m.id, m]));

    // Validasi ketersediaan stok sebelum membuka transaksi
    for (const item of items) {
      const menuId = Number(item.menuId);
      const qty = Number(item.quantity);
      const currentMenu = menuMap.get(menuId);

      if (!currentMenu || !currentMenu.isAvailable || currentMenu.stock < qty) {
        return NextResponse.json(
          {
            error: `Stok tidak mencukupi untuk ${currentMenu?.name || 'Menu'} (sisa ${
              currentMenu?.stock ?? 0
            })`,
          },
          { status: 400 }
        );
      }
    }

    const orderCode = generateOrderCode(orderSource, orderCount + 1);

    // Jalankan transaksi tulis dengan timeout lebih longgar untuk koneksi cloud
    const createdOrder = await prisma.$transaction(
      async (tx) => {
        // 1. Update stok seluruh item secara paralel
        await Promise.all(
          items.map((item: any) => {
            const menuId = Number(item.menuId);
            const qty = Number(item.quantity);
            const currentMenu = menuMap.get(menuId)!;
            const remainingStock = currentMenu.stock - qty;

            return tx.menu.update({
              where: { id: menuId },
              data: {
                stock: remainingStock,
                ...(remainingStock <= 0 ? { isAvailable: false } : {}),
              },
            });
          })
        );

        // 2. Buat record pesanan beserta item-nya
        const order = await tx.order.create({
          data: {
            orderCode,
            customerName: customerName || 'Guest',
            orderType,
            orderSource,
            status: 'NEW',
            paymentMethod,
            paymentStatus: orderSource === 'POS_CASHIER' ? 'PAID' : 'UNPAID',
            subtotal,
            taxAmount,
            totalAmount,
            notes: notes || null,
            tableId: tableRecord ? tableRecord.id : null,
            shiftId: activeShift ? activeShift.id : null,
            items: {
              create: items.map((item: any) => ({
                menuId: Number(item.menuId),
                quantity: Number(item.quantity),
                unitPrice: Number(item.unitPrice),
                subtotal: Number(item.unitPrice) * Number(item.quantity),
                sugarLevel: item.sugarLevel || null,
                iceLevel: item.iceLevel || null,
                itemNote: item.itemNote || null,
              })),
            },
          },
          include: {
            table: true,
            items: { include: { menu: true } },
          },
        });

        // 3. Tandai meja terisi jika Dine-In
        if (tableRecord && orderType === 'DINE_IN') {
          await tx.table.update({
            where: { id: tableRecord.id },
            data: {
              status: orderSource === 'POS_CASHIER' ? 'OCCUPIED' : 'WAITING_PAYMENT',
            },
          });
        }

        return order;
      },
      {
        maxWait: 10000,
        timeout: 20000,
      }
    );

    return NextResponse.json(createdOrder, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/orders error:', error);
    return NextResponse.json({ error: 'Gagal membuat pesanan' }, { status: 500 });
  }
}