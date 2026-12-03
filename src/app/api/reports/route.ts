import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get('range') || 'today';

    // Hitung batas tanggal awal berdasarkan filter
    const now = new Date();
    let startDate: Date | null = null;

    if (range === 'today') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    } else if (range === '7d') {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
    } else if (range === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    }

    const orders = await prisma.order.findMany({
      where: {
        paymentStatus: 'PAID',
        ...(startDate ? { createdAt: { gte: startDate } } : {}),
      },
      include: {
        table: true,
        items: {
          include: {
            menu: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Hitung total omzet & jumlah pesanan
    const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalOrders = orders.length;
    const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    // Ringkasan per metode pembayaran (QRIS vs Cash vs Card)
    const paymentSummary = {
      QRIS: { count: 0, total: 0 },
      CASHIER_CASH: { count: 0, total: 0 },
      CASHIER_CARD: { count: 0, total: 0 },
    };

    // Hitung menu terlaris
    const menuSalesMap = new Map<
      number,
      { name: string; category: string; qty: number; revenue: number }
    >();

    for (const order of orders) {
      const method = order.paymentMethod as keyof typeof paymentSummary;
      if (paymentSummary[method]) {
        paymentSummary[method].count += 1;
        paymentSummary[method].total += order.totalAmount;
      }

      for (const item of order.items) {
        const existing = menuSalesMap.get(item.menuId);
        if (existing) {
          existing.qty += item.quantity;
          existing.revenue += item.subtotal;
        } else {
          menuSalesMap.set(item.menuId, {
            name: item.menu.name,
            category: item.menu.category,
            qty: item.quantity,
            revenue: item.subtotal,
          });
        }
      }
    }

    const topMenus = Array.from(menuSalesMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return NextResponse.json({
      range,
      summary: {
        totalRevenue,
        totalOrders,
        averageOrderValue,
      },
      paymentMethods: {
        qris: paymentSummary.QRIS,
        cash: paymentSummary.CASHIER_CASH,
        card: paymentSummary.CASHIER_CARD,
      },
      topMenus,
      transactions: orders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        customerName: o.customerName,
        tableLabel: o.table?.label || (o.orderType === 'TAKEAWAY' ? 'Takeaway' : 'Dine-in'),
        orderSource: o.orderSource,
        paymentMethod: o.paymentMethod,
        totalAmount: o.totalAmount,
        createdAt: o.createdAt,
        itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
      })),
    });
  } catch (error) {
    console.error('Reports API error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat data laporan penjualan.' },
      { status: 500 }
    );
  }
}