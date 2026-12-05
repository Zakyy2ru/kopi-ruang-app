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

    // Agregasi total quantity per menuId (antisipasi 1 menu dipesan dalam beberapa baris berbeda modifier/catatan)
    const qtyByMenuId = new Map<number, number>();
    for (const item of items) {
      const mId = Number(item.menuId);
      const q = Number(item.quantity);
      if (q <= 0) {
        return NextResponse.json({ error: 'Jumlah item tidak valid' }, { status: 400 });
      }
      qtyByMenuId.set(mId, (qtyByMenuId.get(mId) || 0) + q);
    }

    const menuIds = Array.from(qtyByMenuId.keys());

    // Jalankan query pembacaan awal secara paralel
    const [lastOrder, tableRecord, activeShift, menuRecords] = await Promise.all([
      prisma.order.findFirst({
        orderBy: { id: 'desc' },
        select: { id: true },
      }),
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

    // Validasi ketersediaan stok total per menu sebelum membuka transaksi
    for (const [menuId, totalQty] of qtyByMenuId.entries()) {
      const currentMenu = menuMap.get(menuId);

      if (!currentMenu || !currentMenu.isAvailable || currentMenu.stock < totalQty) {
        return NextResponse.json(
          {
            error: `Stok tidak mencukupi untuk ${currentMenu?.name || 'Menu'} (sisa ${
              currentMenu?.stock ?? 0
            }, diminta ${totalQty})`,
          },
          { status: 400 }
        );
      }
    }

    const nextSequence = (lastOrder?.id ?? 0) + 1;
    const orderCode = generateOrderCode(orderSource, nextSequence);

    // Jalankan transaksi tulis secara atomik
    const createdOrder = await prisma.$transaction(
      async (tx) => {
        // 1. Potong stok secara atomik per menuId dengan syarat stock >= totalQty
        for (const [menuId, totalQty] of qtyByMenuId.entries()) {
          const currentMenu = menuMap.get(menuId)!;

          const updated = await tx.menu.updateMany({
            where: {
              id: menuId,
              isAvailable: true,
              stock: { gte: totalQty },
            },
            data: {
              stock: { decrement: totalQty },
            },
          });

          if (updated.count === 0) {
            throw new Error(
              `STOCK_INSUFFICIENT:${currentMenu.name}:${currentMenu.stock}`
            );
          }

          // Jika stok tepat habis (0), nonaktifkan isAvailable
          if (currentMenu.stock - totalQty <= 0) {
            await tx.menu.update({
              where: { id: menuId },
              data: { stock: 0, isAvailable: false },
            });
          }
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
      },
      {
        maxWait: 10000,
        timeout: 20000,
      }
    );

    return NextResponse.json(createdOrder, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/orders error:', error);

    if (typeof error?.message === 'string' && error.message.startsWith('STOCK_INSUFFICIENT:')) {
      const [, menuName, sisa] = error.message.split(':');
      return NextResponse.json(
        { error: `Stok ${menuName} baru saja habis atau tidak mencukupi (sisa ${sisa}).` },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: 'Gagal membuat pesanan' }, { status: 500 });
  }
}