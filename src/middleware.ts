import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PROTECTED_PREFIXES = ['/pos', '/queue', '/tables', '/menus', '/reports'];
const COOKIE_NAME = 'kopi_ruang_staff_session';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtectedRoute = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(COOKIE_NAME)?.value;

  if (sessionCookie !== 'authenticated') {
    const loginUrl = new URL('/staff-login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/pos/:path*', '/queue/:path*', '/tables/:path*', '/menus/:path*', '/reports/:path*'],
};