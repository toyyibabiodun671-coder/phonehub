import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Pages that need login
const PROTECTED = ['/dashboard', '/inventory', '/buy', '/sell', '/swap', '/accessories', '/customers', '/transactions', '/admin', '/settings', '/staff'];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + '/'));
  if (!isProtected) return NextResponse.next();

  // Supabase stores session in cookies starting with sb-...-auth-token
  const hasSession = req.cookies.getAll().some((c) => c.name.includes('auth-token') || c.name.startsWith('sb-'));
  if (hasSession) return NextResponse.next();

  const loginUrl = req.nextUrl.clone();
  loginUrl.pathname = '/login';
  loginUrl.searchParams.set('next', pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/dashboard/:path*', '/inventory/:path*', '/buy/:path*', '/sell/:path*', '/swap/:path*', '/accessories/:path*', '/customers/:path*', '/transactions/:path*', '/admin/:path*', '/settings/:path*', '/staff/:path*'],
};