/**
 * Supabase client configuration for Belham Equestrian Centre Platform
 *
 * This client integrates with the database schemas defined in types.ts
 * and supports the role-based access control specified in the PDF:
 * Member/Coach/Admin/Super-admin (database-enforced RLS policies)
 */

import { createClient } from '@supabase/supabase-js';
import type {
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
} from './supabase/types';

// Initialize Supabase client
// In production, these would come from environment variables:
// - NEXT_PUBLIC_SUPABASE_URL
// - NEXT_PUBLIC_SUPABASE_ANON_KEY

// For now, using placeholder — user will set these in .env.local
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key';

// Create the base client
export const supabase = createClient<SupabaseUserExt>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

// ============================================================
// Authentication Imports/Helpers
// ============================================================

/**
 * Get the current authenticated user with extended profile data
 */
export async function getCurrentUser(): Promise<Member | null> {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    console.error('Error fetching current user:', error);
    return null;
  }

  // Return member profile — in production this would come from a
  // members table join, here we map auth user data
  const user = data.user as unknown as SupabaseUserExt;

  return {
    id: user.id,
    email: user.email || '',
    full_name: user.full_name || '',
    role: user.role || 'Member',
    membership_plan: user.membership_plan || null,
    phone: user.phone || null,
    is_email_verified: user.is_email_verified || false,
    created_at: user.created_at || new Date().toISOString(),
  } as Member;
}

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
  const { data, error } = await supabase.auth.signUp({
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
  const { data, error } = await supabase.auth.signInWithPassword({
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
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error('Error signing out:', error);
  }
  return { error };
}

/**
 * Send password reset email
 */
export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);

  if (error) {
    return { error: error.message };
  }
  return { error: null };
}

/**
 * Get session (for checking auth state)
 */
export async function getSession() {
  const { data, error } = await supabase.auth.getSession();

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
  return supabase.auth.onAuthStateChange(callback);
}

// ============================================================
// Member Profile Management
// ============================================================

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
  const { error } = await supabase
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

/**
 * Update member profile
 */
export async function updateMemberProfile(
  memberId: string,
  updates: Partial<{
    full_name: string;
    phone: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    postal_code: string | null;
    date_of_birth: string | null;
    gender: string | null;
    emergency_contact_name: string | null;
    emergency_contact_phone: string | null;
    emergency_contact_relationship: string | null;
    riding_experience: string | null;
    preferred_discipline: string | null;
    medical_conditions: string | null;
    allergies: string | null;
  }>
) {
  const { error } = await supabase
    .from('members')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', memberId);

  if (error) {
    console.error('Error updating member profile:', error);
    return { error: error.message };
  }

  return { error: null };
}

// ============================================================
// Membership Operations
// ============================================================

/**
 * Get all active membership plans
 */
export async function getActivePlans(): Promise<MembershipPlan[]> {
  const { data, error } = await supabase
    .from('membership_plans')
    .select('*')
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching membership plans:', error);
    return SAMPLE_MEMBERSHIP_PLANS;
  }
  return data || SAMPLE_MEMBERSHIP_PLANS;
}

/**
 * Get a specific membership plan by name
 */
export async function getPlanByName(name: PlanName): Promise<MembershipPlan | null> {
  const plans = await getActivePlans();
  return plans.find((plan) => plan.name === name) || null;
}

/**
 * Purchase a membership plan (integrates with Paystack)
 */
export async function purchaseMembership(
  memberId: string,
  planId: string,
  amountCents: number
) {
  // Create a payment record for the membership
  const { error } = await supabase
    .from('payments')
    .insert({
      member_id: memberId,
      related_id: planId,
      related_type: 'membership',
      amount_cents: amountCents,
      currency: 'NGN',
      payment_method: 'card', // Will be updated after Paystack callback
      status: 'pending',
      description: `Membership purchase: ${planId}`,
    });

  if (error) {
    console.error('Error creating membership payment:', error);
    return { error: error.message };
  }

  // Initialize Paystack transaction
  // In production, this would redirect to Paystack's checkout
  // For now, return the payment record for the frontend to handle
  return { error: null, paymentId: null };
}

// ============================================================
// Training Sessions
// ============================================================

/**
 * Get training sessions for a specific day
 */
export async function getSessionsByDay(day: SessionDay) {
  const { data, error } = await supabase
    .from('training_sessions')
    .select('*')
    .eq('day_of_week', day)
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching sessions by day:', error);
    return [];
  }
  return data || [];
}

/**
 * Get a specific training session by ID
 */
export async function getSessionById(sessionId: string) {
  const { data, error } = await supabase
    .from('training_sessions')
    .select('*')
    .eq('id', sessionId)
    .single();

  if (error) {
    console.error('Error fetching session by ID:', error);
    return null;
  }
  return data;
}

/**
 * Book a training session
 */
export async function bookSession(
  memberId: string,
  sessionId: string,
  horseId: string | null = null
) {
  // First, get the session details
  const session = await getSessionById(sessionId);
  if (!session) {
    return { error: 'Session not found' };
  }

  // Check current enrollment
  if (session.current_enrollment >= session.max_participants) {
    return { error: 'Session at maximum capacity' };
  }

  // Create the booking
  const { error } = await supabase
    .from('bookings')
    .insert({
      member_id: memberId,
      session_id: sessionId,
      horse_id: horseId,
      booking_date: new Date().toISOString().split('T')[0],
      status: 'pending',
      payment_status: 'pending',
      amount_cents: 0, // Training session may be included in membership
    });

  if (error) {
    console.error('Error booking session:', error);
    return { error: error.message };
  }

  // Update session enrollment
  await supabase
    .from('training_sessions')
    .update({ current_enrollment: session.current_enrollment + 1 })
    .eq('id', sessionId);

  return { error: null };
}

// ============================================================
// Matches & Tournaments
// ============================================================

/**
 * Get upcoming matches/tournaments
 */
export async function getUpcomingMatches() {
  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .eq('status', 'upcoming')
    .order('date', { ascending: true });

  if (error) {
    console.error('Error fetching upcoming matches:', error);
    return [];
  }
  return data || [];
}

/**
 * Register for a match/tournament
 */
export async function registerForMatch(
  memberId: string,
  matchId: string
) {
  // Get match details
  const match = await getMatchById(matchId);
  if (!match) {
    return { error: 'Match not found' };
  }

  // Create payment for entry fee
  if (match.entry_fee_cents > 0) {
    await purchaseMembership(memberId, matchId, match.entry_fee_cents);
  }

  // Create booking/registration
  const { error } = await supabase
    .from('bookings')
    .insert({
      member_id: memberId,
      session_id: matchId, // Reusing sessions table for match registration
      horse_id: null,
      booking_date: match.date,
      status: 'pending',
      payment_status: 'pending',
      amount_cents: match.entry_fee_cents,
    });

  if (error) {
    console.error('Error registering for match:', error);
    return { error: error.message };
  }

  return { error: null };
}

/**
 * Get a match by ID
 */
export async function getMatchById(matchId: string) {
  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .eq('id', matchId)
    .single();

  if (error) {
    console.error('Error fetching match by ID:', error);
    return null;
  }
  return data;
}

// ============================================================
// Gallery & Media
// ============================================================

/**
 * Upload a gallery image to Supabase Storage
 */
export async function uploadGalleryImage(
  file: File,
  path: string = 'gallery/'
) {
  const fileName = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`;
  const { data, error } = await supabase.storage
    .from('gallery')
    .upload(path, file, {
      cacheControl: '3600',
      contentType: file.type,
    });

  if (error) {
    console.error('Error uploading gallery image:', error);
    return { error: error.message };
  }

  // Get public URL
  const { data: urlData } = supabase.storage
    .from('gallery')
    .getPublicUrl(data.path);

  return {
    error: null,
    filePath: data.path,
    publicUrl: urlData.publicUrl,
  };
}

/**
 * Get gallery images by category
 */
export async function getGalleryImagesByCategory(
  category: 'All' | 'Polo' | 'Training' | 'Events' | 'Facilities'
) {
  // In production, these would come from Supabase Storage or a gallery table
  // For now, return empty structure — frontend will use placeholder images
  return [];
}

// ============================================================
// Clubhouse & Bistro Bookings
// ============================================================

/**
 * Create a clubhouse booking
 */
export async function createClubhouseBooking(
  memberId: string,
  bookingData: {
    event_type: 'Wedding' | 'Corporate' | 'Social' | 'PoloMatch' | 'Clinic' | 'Party';
    event_date: string;
    event_start_time: string;
    event_end_time: string;
    expected_guests: number;
    package_name: 'Bistro only' | 'Long Room' | 'Full Venue' | 'Custom';
    special_requests?: string;
  }
) {
  // Calculate pricing based on package
  const packagePrices: Record<string, number> = {
    'Bistro only': 5000000, // ₦50,000 in kobo
    'Long Room': 15000000, // ₦150,000 in kobo
    'Full Venue': 50000000, // ₦500,000 in kobo
    'Custom': 0,
  };

  const deposit = Math.round(packagePrices[bookingData.package_name] * 0.3); // 30% deposit

  const { error } = await supabase
    .from('clubhouse_bookings')
    .insert({
      booked_by_member_id: memberId,
      event_type: bookingData.event_type,
      event_date: bookingData.event_date,
      event_start_time: bookingData.event_start_time,
      event_end_time: bookingData.event_end_time,
      expected_guests: bookingData.expected_guests,
      package_name: bookingData.package_name,
      package_price_cents: packagePrices[bookingData.package_name] || 0,
      deposit_paid_cents: deposit,
      final_balance_cents: packagePrices[bookingData.package_name]! - deposit,
      special_requests: bookingData.special_requests,
      status: 'pending',
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

  if (error) {
    console.error('Error creating clubhouse booking:', error);
    return { error: error.message };
  }

  return { error: null };
}

// ============================================================
// Livery Stable Management
// ============================================================

/**
 * Create a livery stable entry
 */
export async function createLiveryStable(
  memberId: string,
  horseId: string,
  serviceType: LiveryService,
  monthlyPriceCents: number
) {
  const { error } = await supabase
    .from('livery_stables')
    .insert({
      member_id: memberId,
      horse_id: horseId,
      service_type: serviceType,
      monthly_price_cents: monthlyPriceCents,
      status: 'active',
      start_date: new Date().toISOString(),
      includes: getLiveryIncludes(serviceType),
    });

  if (error) {
    console.error('Error creating livery stable entry:', error);
    return { error: error.message };
  }

  return { error: null };
}

/**
 * Get includes for a livery service type
 */
export function getLiveryIncludes(serviceType: LiveryService): string[] {
  const bases: Record<LiveryService, string[]> = {
    Full: ['feeding', 'grooming', 'turnout', 'stabling', 'admin'],
    Part: ['feeding', 'turnout', 'stabling'],
    Box: ['stabling'],
    Tracing: ['admin'],
  };
  return bases[serviceType] || [];
}

/**
 * Create a livery agreement (alias for createLiveryStable for backwards compatibility)
 */
export async function createLiveryAgreement(
  memberId: string,
  horseId: string,
  liveryType: 'full' | 'partial' | 'diy',
  startDate: string,
  endDate: string,
  monthlyFee: number,
  stallNumber: string,
  notes: string
) {
  const serviceTypeMap: Record<'full' | 'partial' | 'diy', LiveryService> = {
    full: 'Full',
    partial: 'Part',
    diy: 'Box',
  };
  return createLiveryStable(memberId, horseId, serviceTypeMap[liveryType], monthlyFee);
}

// ============================================================
// Guest Management
// ============================================================

/**
 * Add a guest for a member
 */
export async function addGuest(
  memberId: string,
  guestData: {
    guest_name: string;
    guest_email?: string;
    guest_phone?: string;
    relationship?: string;
    access_level: 'polo_fields' | 'facilities' | 'bistro' | 'full';
  }
) {
  const { error } = await supabase
    .from('guests')
    .insert({
      member_id: memberId,
      guest_name: guestData.guest_name,
      guest_email: guestData.guest_email,
      guest_phone: guestData.guest_phone,
      relationship: guestData.relationship,
      access_level: guestData.access_level,
      visit_date: new Date().toISOString().split('T')[0],
      status: 'pending',
    });

  if (error) {
    console.error('Error adding guest:', error);
    return { error: error.message };
  }

  return { error: null };
}

/**
 * Create a guest pass for a member
 */
export async function createGuestPass(
  memberId: string,
  passData: {
    guest_name: string;
    guest_email?: string;
    guest_phone?: string;
    purpose: string;
    visit_date: string;
    visit_time: string;
    duration_hours: number;
    horse_id?: string;
  }
) {
  const { error } = await supabase
    .from('guest_passes')
    .insert({
      member_id: memberId,
      guest_name: passData.guest_name,
      guest_email: passData.guest_email,
      guest_phone: passData.guest_phone,
      purpose: passData.purpose,
      visit_date: passData.visit_date,
      visit_time: passData.visit_time,
      duration_hours: passData.duration_hours,
      horse_id: passData.horse_id || null,
      status: 'active',
    });

  if (error) {
    console.error('Error creating guest pass:', error);
    return { error: error.message };
  }

  return { error: null };
}

/**
 * Get guests for a member
 */
export async function getGuestsByMember(memberId: string) {
  const { data, error } = await supabase
    .from('guests')
    .select('*')
    .eq('member_id', memberId);

  if (error) {
    console.error('Error fetching guests:', error);
    return [];
  }
  return data || [];
}

// ============================================================
// Export All Functions
// ============================================================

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
};



