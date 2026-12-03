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

    // Hitung subtotal, pajak PB1 10%, dan total
    const subtotal = items.reduce(
      (sum: number, item: any) => sum + Number(item.unitPrice) * Number(item.quantity),
      0
    );
    const taxAmount = calculateTax(subtotal, 0.1);
    const totalAmount = subtotal + taxAmount;

    // Cari nomor urutan order hari ini
    const orderCount = await prisma.order.count();
    const orderCode = generateOrderCode(orderSource, orderCount + 1);

    // Cari tableId jika ada nomor meja
    let tableRecord = null;
    if (tableNumber) {
      tableRecord = await prisma.table.findUnique({
        where: { number: String(tableNumber).padStart(2, '0') },
      });
    }

    // Ambil shift aktif
    const activeShift = await prisma.shift.findFirst({ where: { isOpen: true } });

    // Jalankan transaksi database atomik
    const createdOrder = await prisma.$transaction(async (tx) => {
      // 1. Validasi dan kurangi stok masing-masing menu
      for (const item of items) {
        const menuId = Number(item.menuId);
        const qty = Number(item.quantity);

        const currentMenu = await tx.menu.findUnique({
          where: { id: menuId },
          select: { name: true, stock: true, isAvailable: true },
        });

        if (!currentMenu || !currentMenu.isAvailable || currentMenu.stock < qty) {
          throw new Error(
            `STOCK_INSUFFICIENT:${currentMenu?.name || 'Menu'} (sisa ${currentMenu?.stock ?? 0})`
          );
        }

        const remainingStock = currentMenu.stock - qty;

        await tx.menu.update({
          where: { id: menuId },
          data: {
            stock: remainingStock,
            ...(remainingStock <= 0 ? { isAvailable: false } : {}),
          },
        });
      }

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
    });

    return NextResponse.json(createdOrder, { status: 201 });
  } catch (error: any) {
    if (typeof error?.message === 'string' && error.message.startsWith('STOCK_INSUFFICIENT:')) {
      const detail = error.message.replace('STOCK_INSUFFICIENT:', '');
      return NextResponse.json(
        { error: `Stok tidak mencukupi untuk ${detail}` },
        { status: 400 }
      );
    }
    console.error(error);
    return NextResponse.json({ error: 'Gagal membuat pesanan' }, { status: 500 });
  }
}