import { ADMIN_MOCK_COOKIE, ADMIN_SESSION_COOKIE } from '@/lib/admin/cookie';
import { type NextRequest, NextResponse } from 'next/server';

const ADMIN_PREFIX = '/admin';
const ADMIN_PUBLIC_PATHS = [
  '/admin/login',
  '/admin/login/2fa',
  '/admin/login/recovery',
  '/admin/login/locked',
];
const ADMIN_HOSTS = ['admin.trainingview.com', 'admin.trainingview.dev'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host') ?? '';

  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const isAdminHost = ADMIN_HOSTS.some((h) => host === h || host.startsWith(`${h}:`));
  if (isAdminHost && !pathname.startsWith(ADMIN_PREFIX)) {
    const rewritten = pathname === '/' ? '/admin/login' : `${ADMIN_PREFIX}${pathname}`;
    return NextResponse.rewrite(new URL(rewritten, request.url));
  }

  if (pathname.startsWith(ADMIN_PREFIX)) {
    const isAdminPublic = ADMIN_PUBLIC_PATHS.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    );
    const adminCookie =
      request.cookies.get(ADMIN_SESSION_COOKIE)?.value ??
      request.cookies.get(ADMIN_MOCK_COOKIE)?.value;

    if (!adminCookie && !isAdminPublic) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('continue', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (adminCookie && (pathname === '/admin/login' || pathname === '/admin')) {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }

    return NextResponse.next();
  }

  if (pathname === '/') {
    return NextResponse.rewrite(new URL('/admin/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
