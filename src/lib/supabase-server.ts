/**
 * Supabase Server Client for Belham Equestrian Centre Platform
 *
 * This client is used in server components and API routes
 * and works with the Next.js App Router using @supabase/ssr
 */

import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { SupabaseUserExt } from './supabase/types';

export function createSupabaseServerClient() {
  const cookieStore = cookies();

  return createServerClient<SupabaseUserExt>(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key',
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    }
  );
}

// Admin client with service role key for elevated privileges
import { createClient } from '@supabase/supabase-js';

export function createSupabaseAdminClient() {
  return createClient<SupabaseUserExt>(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key',
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}