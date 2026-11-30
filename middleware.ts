// middleware.ts — SERVER gate for PhoneHub

import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const PUBLIC_PATHS = ['/login', '/signup'];
const PROTECTED_PREFIXES = ['/dashboard', '/inventory', '/buy', '/sell', '/swap', '/accessories', '/customers', '/transactions', '/staff', '/settings'];

function isPublic(path: string) {
  return PUBLIC_PATHS.includes(path) || path === '/' || path.startsWith('/_next') || path.startsWith('/favicon');
}

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  let res = NextResponse.next({ request: { headers: req.headers } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  if (path === '/') {
    return NextResponse.redirect(new URL(user ? '/dashboard' : '/login', req.url));
  }

  if (PUBLIC_PATHS.includes(path)) {
    if (user) return NextResponse.redirect(new URL('/dashboard', req.url));
    return res;
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(p + '/')) || path === '/admin' || path.startsWith('/admin/');
  if (!isProtected) return res;
  if (!user) return NextResponse.redirect(new URL('/login', req.url));

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, shop_id')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile) return NextResponse.redirect(new URL('/signup', req.url));

  if (profile.role === 'inactive') {
    await supabase.auth.signOut();
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('reason', 'deactivated');
    return NextResponse.redirect(loginUrl);
  }

  if (path === '/admin' || path.startsWith('/admin/')) {
    if (profile.role !== 'super_admin' && profile.role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
  }

  return res;
}

export const config = {
  matcher: [
    '/',
    '/login',
    '/signup',
    '/dashboard/:path*',
    '/inventory/:path*',
    '/buy/:path*',
    '/sell/:path*',
    '/swap/:path*',
    '/accessories/:path*',
    '/customers/:path*',
    '/transactions/:path*',
    '/staff/:path*',
    '/settings/:path*',
    '/admin/:path*',
  ],
};