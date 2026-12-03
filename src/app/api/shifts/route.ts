import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const activeShift = await prisma.shift.findFirst({
      where: { isOpen: true },
      orderBy: { openedAt: 'desc' },
    });
    return NextResponse.json(activeShift);
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memeriksa shift' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body.action === 'CLOSE') {
      const closed = await prisma.shift.update({
        where: { id: Number(body.shiftId) },
        data: {
          isOpen: false,
          endingCash: Number(body.endingCash || 0),
          closedAt: new Date(),
        },
      });
      return NextResponse.json(closed);
    }

    const newShift = await prisma.shift.create({
      data: {
        cashierName: body.cashierName || 'Aulia',
        startingCash: Number(body.startingCash || 0),
        isOpen: true,
      },
    });
    return NextResponse.json(newShift, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memproses shift' }, { status: 500 });
  }
}