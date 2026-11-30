/**
 * Authentication Middleware for Belham Equestrian Centre Platform
 *
 * Protects member portal routes and handles role-based access
 * Uses Supabase auth session cookies
 */

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Routes that require authentication
const PROTECTED_ROUTES = [
  '/member',
  '/member/dashboard',
  '/member/profile',
  '/member/bookings',
  '/member/horses',
  '/member/matches',
  '/member/livery',
  '/member/guests',
  '/member/payments',
  '/member/clubhouse',
];

// Routes that require specific roles
const ROLE_ROUTES: Record<string, string[]> = {
  '/member/admin': ['Admin', 'Super-admin'],
  '/member/coach': ['Coach', 'Admin', 'Super-admin'],
};

// Public routes that should redirect authenticated users
const AUTH_ROUTES = ['/login', '/signup', '/reset-password'];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Create Supabase client for server-side auth
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Get session
  const { data: { session } } = await supabase.auth.getSession();

  const pathname = request.nextUrl.pathname;

  // Check if route is protected
  const isProtected = PROTECTED_ROUTES.some(route => pathname.startsWith(route));
  const isAuthRoute = AUTH_ROUTES.some(route => pathname.startsWith(route));

  // Redirect unauthenticated users from protected routes
  if (isProtected && !session) {
    const redirectUrl = new URL('/login', request.url);
    redirectUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // Redirect authenticated users from auth routes
  if (isAuthRoute && session) {
    return NextResponse.redirect(new URL('/member/dashboard', request.url));
  }

  // Check role-based access for admin/coach routes
  if (session) {
    for (const [route, allowedRoles] of Object.entries(ROLE_ROUTES)) {
      if (pathname.startsWith(route)) {
        // Get user's role from database
        const { data: member } = await supabase
          .from('members')
          .select('role')
          .eq('id', session.user.id)
          .single();

        if (!member || !allowedRoles.includes(member.role)) {
          return NextResponse.redirect(new URL('/member/dashboard', request.url));
        }
      }
    }
  }

  // Add user info to headers for client-side access
  if (session) {
    response.headers.set('x-user-id', session.user.id);
    response.headers.set('x-user-email', session.user.email || '');
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes (handled separately)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.svg$|public|api).*)',
  ],
};