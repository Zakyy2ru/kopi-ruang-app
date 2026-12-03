import { NextResponse } from 'next/server';
import { Category } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');

    const menus = await prisma.menu.findMany({
      where: {
        ...(category && category !== 'ALL'
          ? { category: category as Category }
          : {}),
        ...(search
          ? {
              name: {
                contains: search,
              },
            }
          : {}),
      },
      orderBy: { id: 'asc' },
    });

    return NextResponse.json(menus);
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat data menu' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!body.name || !body.category || body.price === undefined) {
      return NextResponse.json(
        { error: 'Nama, kategori, dan harga menu wajib diisi' },
        { status: 400 }
      );
    }

const created = await prisma.menu.create({
      data: {
        name: String(body.name).trim(),
        category: body.category as Category,
        description: body.description ? String(body.description).trim() : '',
        price: Number(body.price),
        stock: Number(body.stock ?? 10),
        imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null,
        isAvailable: body.isAvailable !== undefined ? Boolean(body.isAvailable) : true,
        isBestseller: Boolean(body.isBestseller),
        hasModifiers: body.hasModifiers !== undefined ? Boolean(body.hasModifiers) : true,
        hasHotOption: Boolean(body.hasModifiers) && Boolean(body.hasHotOption),
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal menambahkan menu baru' }, { status: 500 });
  }
}