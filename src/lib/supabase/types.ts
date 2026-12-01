/**
 * Database types matching Belham Equestrian Centre Platform Proposal PDF specs
 * These types correspond to the Supabase database schemas defined in the PDF:
 * - members, plans, sessions, bookings, payments, horses, teams, matches,
 *   livery, guests, bistro/clubhouse bookings
 * - Role-based access control: Member/Coach/Admin/Super-admin (database-enforced RLS)
 */

// ============================================================
// Membership Plans
// ============================================================

export type PlanName = "Playing Member" | "Associate Member" | "Student Member";

export interface MembershipPlan {
  id: string;
  name: PlanName;
  price_cents: number; // Price in kobo (₦) — e.g. 50000000 for ₦500,000
  price_currency: "NGN";
  billing_cycle: "yearly";
  benefits: string[];
  eligibility: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Sample plans per PDF spec:
// Playing Member: ₦500,000/year — Full pitch access, training sessions, tournament participation, team selection
// Associate Member: ₦200,000/year — Facility access, social events, gallery access, bistro discounts
// Student Member: ₦100,000/year — Training sessions, facility access, mentorship program

export const SAMPLE_MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: "playing",
    name: "Playing Member",
    price_cents: 50000000, // ₦500,000 × 100 kobo
    price_currency: "NGN",
    billing_cycle: "yearly",
    benefits: ["Full pitch access", "Training sessions", "Tournament participation", "Team selection"],
    eligibility: "Active players",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "associate",
    name: "Associate Member",
    price_cents: 20000000, // ₦200,000 × 100 kobo
    price_currency: "NGN",
    billing_cycle: "yearly",
    benefits: ["Facility access", "Social events", "Gallery access", "Bistro discounts"],
    eligibility: "Polo enthusiasts & supporters",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "student",
    name: "Student Member",
    price_cents: 10000000, // ₦100,000 × 100 kobo
    price_currency: "NGN",
    billing_cycle: "yearly",
    benefits: ["Training sessions", "Facility access", "Mentorship program"],
    eligibility: "Students under 25",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

// ============================================================
// Members
// ============================================================

export type MemberRole = "Member" | "Coach" | "Admin" | "Super-admin";

export interface Member {
  id: string;
  email: string;
  full_name: string;
  role: MemberRole;
  plan_id: string | null; // FK to membership_plans
  phone: string | null;
  date_of_birth: string | null;
  gender: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  riding_experience: string | null;
  preferred_discipline: string | null;
  medical_conditions: string | null;
  allergies: string | null;
  is_active: boolean;
  email_verified: boolean;
  phone_verified: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Horses
// ============================================================

export type HorseGender = "Stallion" | "Mare" | "Gelding";

export interface Horse {
  id: string;
  name: string;
  breed: string;
  gender: HorseGender;
  age: number;
  height_hands: number; // in hands (e.g., 15.2)
  color: string;
  marking_description: string | null;
  owner_member_id: string | null; // FK to members (nullable for centre-owned)
  status: "available" | "in_training" | "competing" | "retired" | "livery";
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Sessions (Training Sessions)
// ============================================================

export type SessionDay = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";

export interface TrainingSession {
  id: string;
  title: string;
  description: string | null;
  day_of_week: SessionDay;
  start_time: string; // e.g., "18:00"
  end_time: string; // e.g., "20:00"
  max_participants: number;
  current_enrollment: number;
  location: "polo_field" | "arena_indoor" | "arena_outdoor" | "stables";
  coach_id: string | null; // FK to members where role = 'Coach'
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Individual Session Instances (for coach scheduling)
// ============================================================

export type SessionStatus = "scheduled" | "completed" | "cancelled" | "no_show";

export interface Session {
  id: string;
  coach_id: string; // FK to members where role = 'Coach'
  member_id: string | null; // FK to members (the student)
  horse_id: string | null; // FK to horses
  title: string;
  description: string | null;
  date: string; // e.g., "2026-01-15"
  start_time: string; // e.g., "09:00"
  end_time: string; // e.g., "10:00"
  notes: string | null;
  status: SessionStatus;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Bookings
// ============================================================

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";

export interface Booking {
  id: string;
  member_id: string; // FK to members
  horse_id: string | null; // FK to horses (null if using centre horse)
  session_id: string; // FK to training_sessions
  booking_date: string; // e.g., "2026-01-15"
  status: BookingStatus;
  payment_status: "pending" | "paid" | "refunded";
  amount_cents: number; // Amount in kobo
  created_at: string;
  updated_at: string;
  training_sessions?: TrainingSession | null; // Joined session data
}

// ============================================================
// Matches / Tournaments
// ============================================================

export type MatchType = "Tournament" | "Match" | "Clinic" | "Chukka" | "Friendly";

export interface MatchRegistration {
  id: string;
  member_id: string; // FK to members
  match_id: string; // FK to matches
  horse_id?: string | null; // FK to horses (optional, assigned horse for the match)
  status: "pending" | "confirmed" | "cancelled" | "waitlisted";
  payment_status: "pending" | "paid" | "refunded";
  amount_cents: number; // In kobo
  created_at: string;
  updated_at: string;
  // Joined relations
  matches?: Match | null;
}

export interface Match {
  id: string;
  title: string;
  description: string | null;
  match_type: MatchType;
  date: string; // e.g., "2026-04-15"
  start_time: string; // e.g., "14:00"
  end_time: string; // e.g., "17:00"
  field_id: string | null; // FK to horses/fields (polo fields)
  venue?: string; // Venue name for display
  participating_teams: string[]; // Array of team IDs or member IDs
  current_teams?: number; // Current number of registered teams (computed from registrations)
  max_teams?: number; // Maximum teams allowed
  entry_fee_cents: number; // In kobo, 0 for social/clinics
  is_public: boolean;
  status: "upcoming" | "live" | "completed" | "postponed";
  created_at: string;
  updated_at: string;
}

// ============================================================
// Teams
// ============================================================

export interface Team {
  id: string;
  name: string;
  captain_member_id: string; // FK to members (the captain)
  members: string[]; // Array of member IDs (typically 3 players + mounts)
  horse_assignments: string[]; // Array of horse IDs
  division: "beginner" | "intermediate" | "advanced" | "open";
  matches_played: number;
  matches_won: number;
  matches_lost: number;
  goals_for: number;
  goals_against: number;
  rating: number; // Team rating for divisional matching
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ==========================================================//
// Bistro & Clubhouse Bookings
// ============================================================

export type EventType = "Wedding" | "Corporate" | "Social" | "PoloMatch" | "Clinic" | "Party";

export interface ClubhouseBooking {
  id: string;
  booked_by_member_id: string; // FK to members
  event_type: EventType;
  event_date: string; // e.g., "2026-12-15"
  event_start_time: string; // e.g., "18:00"
  event_end_time: string; // e.g., "23:00"
  expected_guests: number;
  package_name: "Bistro only" | "Long Room" | "Full Venue" | "Custom";
  package_price_cents: number; // In kobo
  special_requests: string | null;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  deposit_paid_cents: number; // In kobo
  final_balance_cents: number; // In kobo
  created_at: string;
  updated_at: string;
}

// ============================================================
// Livery
// ============================================================

export type LiveryService = "Full" | "Part" | "Box" | "Tracing";
export type LiveryStatus = "active" | "inactive" | "transitioning";

export interface LiveryStable {
  id: string;
  member_id: string; // FK to members
  horse_id: string; // FK to horses
  service_type: LiveryService;
  monthly_price_cents: number; // In kobo
  start_date: string;
  end_date: string | null;
  status: LiveryStatus;
  includes: ["feeding" | "grooming" | "turnout" | "stabling" | "admin"][];
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined relations (from Supabase select with foreign key)
  horses?: Horse | null;
  // UI fields (may come from extended schema or computed)
  stall_number?: string | null;
  monthly_fee?: number;
  livery_type?: 'full' | 'partial' | 'diy';
}

// Alias for backwards compatibility
export type LiveryAgreement = LiveryStable;

// ============================================================
// Guests
// ============================================================

export interface Guest {
  id: string;
  member_id: string; // FK to members (the host)
  guest_name: string;
  guest_email: string | null;
  guest_phone: string | null;
  relationship: string | null; // e.g., "family", "business associate"
  access_level: "polo_fields" | "facilities" | "bistro" | "full";
  visit_date: string | null;
  check_in_time: string | null;
  check_out_time: string | null;
  status: "pending" | "checked_in" | "checked_out" | "no_show";
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface GuestPass {
  id: string;
  member_id: string; // FK to members (the host)
  guest_name: string;
  guest_email: string | null;
  guest_phone: string | null;
  purpose: string;
  visit_date: string;
  visit_time: string;
  duration_hours: number;
  horse_id: string | null; // FK to horses
  status: "active" | "expired" | "cancelled" | "checked_in" | "checked_out";
  created_at: string;
  updated_at: string;
}

// ============================================================
// Payments
// ============================================================

export type PaymentMethod = "card" | "bank_transfer" | "USSD" | "cash" | "instalment";

export type PaymentStatus = "pending" | "completed" | "failed" | "refunded";
export type PaymentType = "membership" | "booking" | "match" | "livery" | "clubhouse";

export interface Payment {
  id: string;
  member_id: string; // FK to members (or booking_id, match_id, etc. with polymorphic association)
  related_id: string; // FK to bookings, matches, memberships, etc.
  related_type: "membership" | "booking" | "match" | "livery" | "clubhouse"; // What this pays for
  amount_cents: number; // In kobo (₦ kobo)
  currency: "NGN";
  payment_method: PaymentMethod;
  status: "pending" | "completed" | "failed" | "refunded";
  transaction_id: string | null; // External payment gateway reference
  paystack_reference: string | null; // Paystack-specific transaction reference
  reference: string | null; // Internal reference
  paid_at: string | null;
  description: string;
  metadata?: Record<string, string>; // Additional payment metadata
  created_at: string;
  updated_at: string;
}

// ============================================================
// Index/Lookup Types
// ============================================================

export { MembershipPlan, Member, Horse, TrainingSession, Booking, Match, Team, ClubhouseBooking, LiveryStable, Guest, GuestPass, Payment, Session, MemberRole, PlanName, HorseGender, SessionDay, MatchType, PaymentMethod, BookingStatus, SessionStatus };

// ============================================================
// Paystack Integration Types
// ============================================================

export interface PaystackTransactionInit {
  email: string;
  amount: number; // In kobo (₦ × 100)
  reference?: string;
  callback_url?: string;
  metadata?: Record<string, string>;
}

export interface PaystackTransactionVerify {
  status: "success" | "failed" | "abandoned";
  transaction_id: string;
  amount: number; // In kobo
  bank: string | null;
  paid_at: string | null;
  reference: string;
}

// ============================================================
// Auth Session User Extensions
// ============================================================

export interface SupabaseUserExt extends Record<string, unknown> {
  id: string;
  email: string;
  full_name: string | null;
  role: MemberRole;
  membership_plan: MembershipPlan | null;
  phone: string | null;
  is_email_verified: boolean;
  created_at: string;
}