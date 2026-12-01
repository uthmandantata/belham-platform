/**
 * Supabase Browser Client for Belham Equestrian Centre Platform
 *
 * This client is used in client-side components (marked with 'use client')
 * and works with the Next.js App Router using @supabase/ssr
 * Re-exports auth functions and utilities from '@/lib/supabase' for client components
 */

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseUserExt } from './supabase/types';

// Re-export auth functions and utilities needed by client components
export {
  signUp,
  signIn,
  signOut,
  resetPassword,
  getSession,
  onAuthStateChange,
  getCurrentUser,
  createMemberProfile,
  updateMemberProfile,
  getActivePlans,
  getPlanByName,
  purchaseMembership,
  getSessionsByDay,
  getSessionById,
  bookSession,
  getUpcomingMatches,
  registerForMatch,
  getMatchById,
  uploadGalleryImage,
  getGalleryImagesByCategory,
  createClubhouseBooking,
  createLiveryStable,
  createLiveryAgreement,
  getLiveryIncludes,
  addGuest,
  getGuestsByMember,
  createGuestPass,
} from './supabase';

// Re-export types
export type {
  Member,
  MemberRole,
  MembershipPlan,
  TrainingSession,
  Booking,
  Match,
  Team,
  ClubhouseBooking,
  LiveryStable,
  Guest,
  GuestPass,
  Payment,
  PaystackTransactionInit,
  PaystackTransactionVerify,
  SupabaseUserExt,
  PlanName,
  HorseGender,
  SessionDay,
  MatchType,
  PaymentMethod,
  BookingStatus,
  LiveryService,
} from './supabase';

// Browser-specific client using @supabase/ssr for proper SSR support
export const supabaseBrowser = createBrowserClient<SupabaseUserExt>(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key'
);

// Hook for using Supabase in client components
export function useSupabaseBrowser() {
  return supabaseBrowser;
}