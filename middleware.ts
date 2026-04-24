import { type NextRequest, NextResponse } from 'next/server';

// Mock auth middleware — implements feedback_dev_auth_ux.md rules:
//   - Default entry: if no auth cookie, set one (mock_auth=true by default in dev).
//   - Protected routes redirect to /login if mock_auth=false.
//   - /login, /register, etc. are public.
//
// When real backend lands, swap the cookie check for a real session/JWT validation.

const PUBLIC_ROUTES = ['/login', '/register', '/recovery', '/legal'];
const AUTH_COOKIE = 'tv_mock_auth';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Static assets, Next internals, API routes → bypass.
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.') // files like favicon.ico
  ) {
    return NextResponse.next();
  }

  const isPublic = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));
  const authCookie = request.cookies.get(AUTH_COOKIE)?.value;
  const defaultAuth = process.env.NEXT_PUBLIC_MOCK_AUTH_DEFAULT !== 'false';

  // On first visit (no cookie set yet), seed with the default auth state.
  if (authCookie === undefined) {
    const response = NextResponse.next();
    response.cookies.set(AUTH_COOKIE, String(defaultAuth), {
      path: '/',
      sameSite: 'lax',
      httpOnly: false,
    });
    return response;
  }

  const isAuth = authCookie === 'true';

  // Not authenticated + accessing protected route → redirect to /login.
  if (!isAuth && !isPublic) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated + on /login → redirect to Home.
  if (isAuth && isPublic) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
