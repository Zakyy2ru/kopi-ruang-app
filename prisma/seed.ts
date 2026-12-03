import { PrismaClient, Category } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Mulai seeding data Kopi & Ruang...');

  // 1. Seed Data Meja (Table 01 - Table 10)
  for (let i = 1; i <= 10; i++) {
    const numStr = String(i).padStart(2, '0');
    await prisma.table.upsert({
      where: { number: numStr },
      update: {},
      create: {
        number: numStr,
        label: `Table ${numStr}`,
        qrToken: `kr-tbl-${numStr}-2026`,
        status: i === 4 ? 'OCCUPIED' : 'AVAILABLE',
      },
    });
  }

  // 2. Seed Data Menu (Sesuai Desain Figma)
  const menus = [
    {
      name: 'Kopi Susu Ruang',
      description: 'Espresso, fresh milk, and a little palm sugar magic.',
      price: 28000,
      category: Category.SIGNATURE_COFFEE,
      imageUrl: '/images/menu/kopi-susu-ruang.jpg',
      stock: 30,
      isBestseller: true,
      hasModifiers: true,
    },
    {
      name: 'Iced Americano',
      description: 'Double shot espresso, crisp & bold.',
      price: 24000,
      category: Category.SIGNATURE_COFFEE,
      imageUrl: '/images/menu/iced-americano.jpg',
      stock: 24,
      isBestseller: false,
      hasModifiers: true,
    },
    {
      name: 'Matcha Latte',
      description: 'Ceremonial matcha whisked with creamy fresh milk.',
      price: 32000,
      category: Category.NON_COFFEE,
      imageUrl: '/images/menu/matcha-latte.jpg',
      stock: 18,
      isBestseller: false,
      hasModifiers: true,
    },
    {
      name: 'Iced Chocolate',
      description: 'Rich dark cocoa blended with chilled milk.',
      price: 30000,
      category: Category.NON_COFFEE,
      imageUrl: '/images/menu/iced-chocolate.jpg',
      stock: 20,
      isBestseller: false,
      hasModifiers: true,
    },
    {
      name: 'Nasi Goreng Kampung',
      description: 'Traditional wok-fried rice served with sunny-side-up egg & crackers.',
      price: 42000,
      category: Category.MAIN_COURSE,
      imageUrl: '/images/menu/nasi-goreng.jpg',
      stock: 12,
      isBestseller: false,
      hasModifiers: false,
    },
    {
      name: 'Chicken Rice Bowl',
      description: 'Crispy sesame glazed chicken over warm steamed rice.',
      price: 45000,
      category: Category.MAIN_COURSE,
      imageUrl: '/images/menu/chicken-rice-bowl.jpg',
      stock: 8,
      isBestseller: false,
      hasModifiers: false,
    },
    {
      name: 'Butter Croissant',
      description: 'Flaky golden layers baked with pure French butter.',
      price: 22000,
      category: Category.PASTRY,
      imageUrl: '/images/menu/butter-croissant.jpg',
      stock: 6,
      isBestseller: false,
      hasModifiers: false,
    },
    {
      name: 'Almond Danish',
      description: 'Crispy pastry topped with toasted almonds & sweet custard.',
      price: 26000,
      category: Category.PASTRY,
      imageUrl: '/images/menu/almond-danish.jpg',
      stock: 4,
      isBestseller: false,
      hasModifiers: false,
    },
  ];

  // Bersihkan menu lama jika re-seed agar tidak duplikat
  const existingMenuCount = await prisma.menu.count();
  if (existingMenuCount === 0) {
    await prisma.menu.createMany({ data: menus });
  }

  // 3. Seed Shift Kasir Aktif
  const openShift = await prisma.shift.findFirst({ where: { isOpen: true } });
  if (!openShift) {
    await prisma.shift.create({
      data: {
        cashierName: 'Aulia',
        startingCash: 500000,
        isOpen: true,
      },
    });
  }

  console.log('Seeding data selesai!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });