import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const SESSION_COOKIE = 'kopi_ruang_staff_session';
const NAME_COOKIE = 'kopi_ruang_staff_name';

interface StaffAccount {
  name: string;
  pin: string;
  role: string;
}

// Daftar PIN per kasir (bisa dioverride via env CASHIER_ACCOUNTS format JSON jika perlu)
function getStaffAccounts(): StaffAccount[] {
  if (process.env.CASHIER_ACCOUNTS) {
    try {
      const parsed = JSON.parse(process.env.CASHIER_ACCOUNTS);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // Fallback ke daftar default jika format env tidak valid
    }
  }

  return [
    {
      name: process.env.CASHIER_NAME || 'Dzaky',
      pin: process.env.CASHIER_PIN || '050623',
      role: 'Head Cashier',
    },
    {
      name: 'Aulia',
      pin: '112233',
      role: 'Barista & Cashier',
    },
    {
      name: 'Raka',
      pin: '445566',
      role: 'Cashier',
    },
  ];
}

export async function GET() {
  const cookieStore = await cookies();
  const isAuthenticated = cookieStore.get(SESSION_COOKIE)?.value === 'authenticated';

  if (!isAuthenticated) {
    return NextResponse.json({ authenticated: false, name: null }, { status: 401 });
  }

  const staffName = cookieStore.get(NAME_COOKIE)?.value || 'Staff';
  return NextResponse.json({ authenticated: true, name: staffName });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const inputPin = String(body.pin || '').trim();
    const accounts = getStaffAccounts();

    const matchedStaff = accounts.find((acc) => acc.pin === inputPin);

    if (!matchedStaff) {
      return NextResponse.json(
        { error: 'PIN kasir tidak sesuai. Silakan coba lagi.' },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      success: true,
      name: matchedStaff.name,
      role: matchedStaff.role,
    });

    const cookieOptions = {
      httpOnly: true,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 60 * 60 * 12, // Berlaku 12 jam (1 shift kerja)
    };

    response.cookies.set(SESSION_COOKIE, 'authenticated', cookieOptions);
    response.cookies.set(NAME_COOKIE, matchedStaff.name, cookieOptions);

    return response;
  } catch {
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(NAME_COOKIE);
  return response;
}