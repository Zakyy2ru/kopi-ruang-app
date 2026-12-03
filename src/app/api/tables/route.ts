import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const tables = await prisma.table.findMany({
      include: {
        orders: {
          where: {
            status: {
              notIn: ['SERVED', 'CANCELLED'],
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
      orderBy: {
        number: 'asc',
      },
    });

    return NextResponse.json(tables);
  } catch (error) {
    console.error('GET /api/tables error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat data meja.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { tableId, status } = body;

    if (!tableId) {
      return NextResponse.json(
        { error: 'tableId wajib disertakan.' },
        { status: 400 }
      );
    }

    const targetStatus = status || 'AVAILABLE';

    // Jalankan secara atomik: ubah status meja & tandai order aktif di meja tersebut sebagai SERVED
    const updatedTable = await prisma.$transaction(async (tx) => {
      if (targetStatus === 'AVAILABLE') {
        await tx.order.updateMany({
          where: {
            tableId: Number(tableId),
            status: {
              notIn: ['SERVED', 'CANCELLED'],
            },
          },
          data: {
            status: 'SERVED',
          },
        });
      }

      return tx.table.update({
        where: { id: Number(tableId) },
        data: { status: targetStatus },
      });
    });

    return NextResponse.json(updatedTable);
  } catch (error) {
    console.error('PATCH /api/tables error:', error);
    return NextResponse.json(
      { error: 'Gagal memperbarui status meja.' },
      { status: 500 }
    );
  }
}