import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id: Number(id) },
      include: {
        table: true,
        items: { include: { menu: { select: { name: true, imageUrl: true } } } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
    }
    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat detail pesanan' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updatedOrder = await prisma.order.update({
      where: { id: Number(id) },
      data: {
        ...(body.status && { status: body.status }),
        ...(body.paymentStatus && { paymentStatus: body.paymentStatus }),
        ...(body.paymentMethod && { paymentMethod: body.paymentMethod }),
      },
      include: {
        table: true,
        items: { include: { menu: { select: { name: true, imageUrl: true } } } },
      },
    });

    // Update status meja otomatis mengikuti perkembangan pesanan
    if (updatedOrder.tableId) {
      if (body.paymentStatus === 'PAID') {
        await prisma.table.update({
          where: { id: updatedOrder.tableId },
          data: { status: 'OCCUPIED' },
        });
      } else if (body.status === 'SERVED' || body.status === 'CANCELLED') {
        await prisma.table.update({
          where: { id: updatedOrder.tableId },
          data: { status: 'AVAILABLE' },
        });
      }
    }

    return NextResponse.json(updatedOrder);
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memperbarui pesanan' }, { status: 500 });
  }
}