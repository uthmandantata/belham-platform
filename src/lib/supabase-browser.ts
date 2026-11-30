/**
 * Supabase Browser Client for Belham Equestrian Centre Platform
 *
 * This client is used in client-side components (marked with 'use client')
 * and works with the Next.js App Router using @supabase/ssr
 */

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseUserExt, Member, MemberRole } from './supabase/types';

// For backward compatibility and components that don't use SSR
import { createClient } from '@supabase/supabase-js';

export const supabaseBrowser = createClient<SupabaseUserExt>(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  }
);

/**
 * Sign up a new user with email and password
 * Also creates a basic member profile
 */
export async function signUp(
  email: string,
  password: string,
  fullName: string,
  role: MemberRole = 'Member'
) {
  const { data, error } = await supabaseBrowser.auth.signUp({
    email,
    password,
  });

  if (error) {
    return { error: error.message, data: null };
  }

  // Create basic member profile if sign-up succeeded
  if (data.user) {
    await createMemberProfile({
      id: data.user.id,
      email,
      full_name: fullName,
      role,
    });
  }

  return { error: null, data };
}

/**
 * Log in an existing user
 */
export async function signIn(
  email: string,
  password: string
) {
  const { data, error } = await supabaseBrowser.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message, data: null };
  }

  return { error: null, data };
}

/**
 * Log out the current user
 */
export async function signOut() {
  const { error } = await supabaseBrowser.auth.signOut();

  if (error) {
    console.error('Error signing out:', error);
  }
  return { error };
}

/**
 * Send password reset email
 */
export async function resetPassword(email: string) {
  const { error } = await supabaseBrowser.auth.resetPasswordForEmail(email);

  if (error) {
    return { error: error.message };
  }
  return { error: null };
}

/**
 * Get session (for checking auth state)
 */
export async function getSession() {
  const { data, error } = await supabaseBrowser.auth.getSession();

  if (error) {
    return { error, session: null };
  }
  return { error: null, session: data.session };
}

/**
 * Auth event listener helper
 */
export function onAuthStateChange(
  callback: (event: string, session: import('@supabase/supabase-js').Session | null) => void
) {
  return supabaseBrowser.auth.onAuthStateChange(callback);
}

/**
 * Create a basic member profile in the database
 */
export async function createMemberProfile(memberData: {
  id: string;
  email: string;
  full_name: string;
  role: MemberRole;
  phone?: string;
}) {
  const { error } = await supabaseBrowser
    .from('members')
    .insert({
      id: memberData.id,
      email: memberData.email,
      full_name: memberData.full_name,
      role: memberData.role,
      phone: memberData.phone,
      is_active: true,
      email_verified: false,
      phone_verified: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

  if (error) {
    console.error('Error creating member profile:', error);
    return { error: error.message };
  }

  return { error: null };
}

// Hook for using Supabase in client components
export function useSupabaseBrowser() {
  return supabaseBrowser;
}