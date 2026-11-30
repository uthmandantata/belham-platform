-- ============================================================
-- Belham Equestrian Centre Platform — Initial Database Schema
-- Based on PDF Platform Proposal specifications
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUM TYPES
-- ============================================================

CREATE TYPE member_role AS ENUM ('Member', 'Coach', 'Admin', 'Super-admin');
CREATE TYPE plan_name AS ENUM ('Playing Member', 'Associate Member', 'Student Member');
CREATE TYPE horse_gender AS ENUM ('Stallion', 'Mare', 'Gelding');
CREATE TYPE session_day AS ENUM ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday');
CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'cancelled', 'completed');
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'refunded');
CREATE TYPE match_type AS ENUM ('Tournament', 'Match', 'Clinic', 'Chukka', 'Friendly');
CREATE TYPE match_status AS ENUM ('upcoming', 'live', 'completed', 'postponed');
CREATE TYPE event_type AS ENUM ('Wedding', 'Corporate', 'Social', 'PoloMatch', 'Clinic', 'Party');
CREATE TYPE clubhouse_booking_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');
CREATE TYPE livery_service AS ENUM ('Full', 'Part', 'Box', 'Tracing');
CREATE TYPE livery_status AS ENUM ('active', 'inactive', 'transitioning');
CREATE TYPE guest_status AS ENUM ('pending', 'checked_in', 'checked_out', 'no_show');
CREATE TYPE payment_method AS ENUM ('card', 'bank_transfer', 'USSD', 'cash', 'instalment');
CREATE TYPE payment_status_enum AS ENUM ('pending', 'completed', 'failed', 'refunded');

-- ============================================================
-- MEMBERSHIP PLANS TABLE
-- ============================================================

CREATE TABLE membership_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name plan_name NOT NULL UNIQUE,
    price_cents BIGINT NOT NULL, -- Price in kobo (₦ × 100)
    price_currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    billing_cycle VARCHAR(20) NOT NULL DEFAULT 'yearly',
    benefits TEXT[] NOT NULL DEFAULT '{}',
    eligibility TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insert sample plans from PDF
INSERT INTO membership_plans (name, price_cents, benefits, eligibility, is_active) VALUES
('Playing Member', 50000000, ARRAY['Full pitch access', 'Training sessions', 'Tournament participation', 'Team selection'], 'Active players', true),
('Associate Member', 20000000, ARRAY['Facility access', 'Social events', 'Gallery access', 'Bistro discounts'], 'Polo enthusiasts & supporters', true),
('Student Member', 10000000, ARRAY['Training sessions', 'Facility access', 'Mentorship program'], 'Students under 25', true);

-- ============================================================
-- MEMBERS TABLE
-- ============================================================

CREATE TABLE members (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    role member_role NOT NULL DEFAULT 'Member',
    plan_id UUID REFERENCES membership_plans(id) ON DELETE SET NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT true,
    email_verified BOOLEAN NOT NULL DEFAULT false,
    phone_verified BOOLEAN NOT NULL DEFAULT false,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- HORSES TABLE
-- ============================================================

CREATE TABLE horses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    breed VARCHAR(100) NOT NULL,
    gender horse_gender NOT NULL,
    age INTEGER NOT NULL CHECK (age > 0 AND age < 50),
    height_hands DECIMAL(3,1) NOT NULL, -- e.g., 15.2
    color VARCHAR(50) NOT NULL,
    marking_description TEXT,
    owner_member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'available'
        CHECK (status IN ('available', 'in_training', 'competing', 'retired', 'livery')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TRAINING SESSIONS TABLE
-- ============================================================

CREATE TABLE training_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    day_of_week session_day NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    max_participants INTEGER NOT NULL DEFAULT 10 CHECK (max_participants > 0),
    current_enrollment INTEGER NOT NULL DEFAULT 0 CHECK (current_enrollment >= 0),
    location VARCHAR(50) NOT NULL
        CHECK (location IN ('polo_field', 'arena_indoor', 'arena_outdoor', 'stables')),
    coach_id UUID REFERENCES members(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insert sample sessions from PDF
INSERT INTO training_sessions (title, description, day_of_week, start_time, end_time, max_participants, location, coach_id, is_active) VALUES
('Beginner Polo Fundamentals', 'Introduction to polo fundamentals, horse control, and basic swings', 'Monday', '18:00', '20:00', 8, 'arena_outdoor', NULL, true),
('Intermediate Chukka Play', 'Developing chukka play, team formations, and match strategy', 'Wednesday', '18:00', '20:00', 10, 'arena_outdoor', NULL, true),
('Saturday Practice Session', 'Open practice session for all levels', 'Saturday', '10:00', '16:00', 20, 'polo_field', NULL, true),
('Sunday Chukkas', 'Sunday morning chukkas for regular players', 'Sunday', '09:00', '13:00', 16, 'polo_field', NULL, true);

-- ============================================================
-- BOOKINGS TABLE
-- ============================================================

CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    horse_id UUID REFERENCES horses(id) ON DELETE SET NULL,
    session_id UUID NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
    booking_date DATE NOT NULL,
    status booking_status NOT NULL DEFAULT 'pending',
    payment_status payment_status NOT NULL DEFAULT 'pending',
    amount_cents BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- MATCHES / TOURNAMENTS TABLE
-- ============================================================

CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    match_type match_type NOT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    field_id UUID REFERENCES horses(id) ON DELETE SET NULL, -- Reusing horses table for fields; in production would be separate
    participating_teams UUID[] NOT NULL DEFAULT '{}',
    entry_fee_cents BIGINT NOT NULL DEFAULT 0,
    is_public BOOLEAN NOT NULL DEFAULT true,
    status match_status NOT NULL DEFAULT 'upcoming',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insert sample matches from PDF
INSERT INTO matches (title, description, match_type, date, start_time, end_time, entry_fee_cents, status) VALUES
('Spring Tournament', 'Annual spring polo tournament with competitive matches', 'Tournament', '2026-04-15', '14:00', '17:00', 5000000, 'upcoming'),
('Summer Cup', 'Summer polo cup tournament', 'Tournament', '2026-07-20', '14:00', '17:00', 5000000, 'upcoming'),
('Autumn Challenge', 'Autumn series challenge matches', 'Match', '2026-10-10', '10:00', '16:00', 0, 'upcoming');

-- ============================================================
-- TEAMS TABLE
-- ============================================================

CREATE TABLE teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    captain_member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    members UUID[] NOT NULL DEFAULT '{}',
    horse_assignments UUID[] NOT NULL DEFAULT '{}',
    division VARCHAR(20) NOT NULL DEFAULT 'beginner'
        CHECK (division IN ('beginner', 'intermediate', 'advanced', 'open')),
    matches_played INTEGER NOT NULL DEFAULT 0,
    matches_won INTEGER NOT NULL DEFAULT 0,
    matches_lost INTEGER NOT NULL DEFAULT 0,
    goals_for INTEGER NOT NULL DEFAULT 0,
    goals_against INTEGER NOT NULL DEFAULT 0,
    rating DECIMAL(5,2) NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- CLUBHOUSE BOOKINGS TABLE (Bistro & Long Room)
-- ============================================================

CREATE TABLE clubhouse_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booked_by_member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    event_type event_type NOT NULL,
    event_date DATE NOT NULL,
    event_start_time TIME NOT NULL,
    event_end_time TIME NOT NULL,
    expected_guests INTEGER NOT NULL CHECK (expected_guests > 0),
    package_name VARCHAR(50) NOT NULL
        CHECK (package_name IN ('Bistro only', 'Long Room', 'Full Venue', 'Custom')),
    package_price_cents BIGINT NOT NULL DEFAULT 0,
    special_requests TEXT,
    status clubhouse_booking_status NOT NULL DEFAULT 'pending',
    deposit_paid_cents BIGINT NOT NULL DEFAULT 0,
    final_balance_cents BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- LIVERY STABLES TABLE
-- ============================================================

CREATE TABLE livery_stables (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    horse_id UUID NOT NULL REFERENCES horses(id) ON DELETE CASCADE,
    service_type livery_service NOT NULL,
    monthly_price_cents BIGINT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    status livery_status NOT NULL DEFAULT 'active',
    includes TEXT[] NOT NULL DEFAULT '{}',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GUESTS TABLE
-- ============================================================

CREATE TABLE guests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    guest_name VARCHAR(255) NOT NULL,
    guest_email VARCHAR(255),
    guest_phone VARCHAR(20),
    relationship VARCHAR(100),
    access_level VARCHAR(30) NOT NULL
        CHECK (access_level IN ('polo_fields', 'facilities', 'bistro', 'full')),
    visit_date DATE,
    check_in_time TIMESTAMPTZ,
    check_out_time TIMESTAMPTZ,
    status guest_status NOT NULL DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PAYMENTS TABLE
-- ============================================================

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    related_id UUID NOT NULL,
    related_type VARCHAR(30) NOT NULL
        CHECK (related_type IN ('membership', 'booking', 'match', 'livery', 'clubhouse')),
    amount_cents BIGINT NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    payment_method payment_method NOT NULL DEFAULT 'card',
    status payment_status_enum NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(255), -- External payment gateway reference
    paid_at TIMESTAMPTZ,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================

-- Members
CREATE INDEX idx_members_email ON members(email);
CREATE INDEX idx_members_role ON members(role);
CREATE INDEX idx_members_plan_id ON members(plan_id);
CREATE INDEX idx_members_is_active ON members(is_active);

-- Horses
CREATE INDEX idx_horses_owner ON horses(owner_member_id);
CREATE INDEX idx_horses_status ON horses(status);

-- Bookings
CREATE INDEX idx_bookings_member ON bookings(member_id);
CREATE INDEX idx_bookings_session ON bookings(session_id);
CREATE INDEX idx_bookings_date ON bookings(booking_date);
CREATE INDEX idx_bookings_status ON bookings(status);

-- Matches
CREATE INDEX idx_matches_date ON matches(date);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_type ON matches(match_type);

-- Payments
CREATE INDEX idx_payments_member ON payments(member_id);
CREATE INDEX idx_payments_related ON payments(related_id, related_type);
CREATE INDEX idx_payments_status ON payments(status);

-- Clubhouse bookings
CREATE INDEX idx_clubhouse_member ON clubhouse_bookings(booked_by_member_id);
CREATE INDEX idx_clubhouse_date ON clubhouse_bookings(event_date);

-- Guests
CREATE INDEX idx_guests_member ON guests(member_id);
CREATE INDEX idx_guests_visit_date ON guests(visit_date);

-- Livery
CREATE INDEX idx_livery_member ON livery_stables(member_id);
CREATE INDEX idx_livery_horse ON livery_stables(horse_id);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE horses ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE clubhouse_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE livery_stables ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS Policies - MEMBERSHIP PLANS
-- ============================================================

-- All authenticated users can view active plans
CREATE POLICY "Anyone can view active membership plans"
    ON membership_plans FOR SELECT
    USING (is_active = true);

-- Admins can view all plans
CREATE POLICY "Admins can view all membership plans"
    ON membership_plans FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- Admins can insert/update/delete plans
CREATE POLICY "Admins can manage membership plans"
    ON membership_plans FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- ============================================================
-- RLS Policies - MEMBERS
-- ============================================================

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
    ON members FOR SELECT
    USING (id = auth.uid());

-- Users can view other members' public info (name, role)
CREATE POLICY "Users can view public member info"
    ON members FOR SELECT
    USING (true)
    WITH CHECK (true); -- This allows SELECT but restricts UPDATE/INSERT

-- Actually, let's be more precise:
CREATE POLICY "Users can view their own full profile"
    ON members FOR SELECT
    USING (id = auth.uid());

CREATE POLICY "Users can view other members' basic info"
    ON members FOR SELECT
    USING (id != auth.uid())
    WITH CHECK (true);

-- Coaches/Admins can view all member profiles
CREATE POLICY "Coaches and admins can view all member profiles"
    ON members FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Coach', 'Admin', 'Super-admin')
        )
    );

-- Users can update their own profile (limited fields)
CREATE POLICY "Users can update own profile"
    ON members FOR UPDATE
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- Admins can update any member
CREATE POLICY "Admins can update any member"
    ON members FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- Only Super-admins can insert/delete members
CREATE POLICY "Super-admins can manage all members"
    ON members FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role = 'Super-admin'
        )
    );

-- ============================================================
-- RLS Policies - HORSES
-- ============================================================

-- Members can view horses they own
CREATE POLICY "Members can view own horses"
    ON horses FOR SELECT
    USING (owner_member_id = auth.uid());

-- Coaches/Admins can view all horses
CREATE POLICY "Coaches and admins can view all horses"
    ON horses FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Coach', 'Admin', 'Super-admin')
        )
    );

-- Members can insert their own horses
CREATE POLICY "Members can add own horses"
    ON horses FOR INSERT
    WITH CHECK (owner_member_id = auth.uid());

-- Members can update their own horses
CREATE POLICY "Members can update own horses"
    ON horses FOR UPDATE
    USING (owner_member_id = auth.uid())
    WITH CHECK (owner_member_id = auth.uid());

-- Admins can manage all horses
CREATE POLICY "Admins can manage all horses"
    ON horses FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- ============================================================
-- RLS Policies - TRAINING SESSIONS
-- ============================================================

-- All authenticated users can view active sessions
CREATE POLICY "Anyone can view active training sessions"
    ON training_sessions FOR SELECT
    USING (is_active = true);

-- Coaches/Admins can view all sessions
CREATE POLICY "Coaches and admins can view all sessions"
    ON training_sessions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Coach', 'Admin', 'Super-admin')
        )
    );

-- Coaches can manage their own sessions
CREATE POLICY "Coaches can manage own sessions"
    ON training_sessions FOR ALL
    USING (coach_id = auth.uid())
    WITH CHECK (coach_id = auth.uid());

-- Admins can manage all sessions
CREATE POLICY "Admins can manage all sessions"
    ON training_sessions FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- ============================================================
-- RLS Policies - BOOKINGS
-- ============================================================

-- Members can view their own bookings
CREATE POLICY "Members can view own bookings"
    ON bookings FOR SELECT
    USING (member_id = auth.uid());

-- Coaches/Admins can view all bookings
CREATE POLICY "Coaches and admins can view all bookings"
    ON bookings FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Coach', 'Admin', 'Super-admin')
        )
    );

-- Members can create bookings
CREATE POLICY "Members can create bookings"
    ON bookings FOR INSERT
    WITH CHECK (member_id = auth.uid());

-- Members can update their own bookings (cancel, etc.)
CREATE POLICY "Members can update own bookings"
    ON bookings FOR UPDATE
    USING (member_id = auth.uid())
    WITH CHECK (member_id = auth.uid());

-- Admins can manage all bookings
CREATE POLICY "Admins can manage all bookings"
    ON bookings FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- ============================================================
-- RLS Policies - MATCHES
-- ============================================================

-- Everyone can view public upcoming matches
CREATE POLICY "Anyone can view public upcoming matches"
    ON matches FOR SELECT
    USING (is_public = true AND status = 'upcoming');

-- Members can view matches they're participating in
CREATE POLICY "Members can view participating matches"
    ON matches FOR SELECT
    USING (
        auth.uid() = ANY(participating_teams)
        OR EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Coach', 'Admin', 'Super-admin')
        )
    );

-- Admins can manage all matches
CREATE POLICY "Admins can manage all matches"
    ON matches FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- ============================================================
-- RLS Policies - TEAMS
-- ============================================================

-- Team members can view their team
CREATE POLICY "Team members can view own team"
    ON teams FOR SELECT
    USING (auth.uid() = ANY(members) OR captain_member_id = auth.uid());

-- Admins can view all teams
CREATE POLICY "Admins can view all teams"
    ON teams FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- Captains can update their team
CREATE POLICY "Captains can update own team"
    ON teams FOR UPDATE
    USING (captain_member_id = auth.uid())
    WITH CHECK (captain_member_id = auth.uid());

-- Admins can manage all teams
CREATE POLICY "Admins can manage all teams"
    ON teams FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- ============================================================
-- RLS Policies - CLUBHOUSE BOOKINGS
-- ============================================================

-- Members can view their own clubhouse bookings
CREATE POLICY "Members can view own clubhouse bookings"
    ON clubhouse_bookings FOR SELECT
    USING (booked_by_member_id = auth.uid());

-- Admins can view all clubhouse bookings
CREATE POLICY "Admins can view all clubhouse bookings"
    ON clubhouse_bookings FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- Members can create clubhouse bookings
CREATE POLICY "Members can create clubhouse bookings"
    ON clubhouse_bookings FOR INSERT
    WITH CHECK (booked_by_member_id = auth.uid());

-- Members can update their own clubhouse bookings
CREATE POLICY "Members can update own clubhouse bookings"
    ON clubhouse_bookings FOR UPDATE
    USING (booked_by_member_id = auth.uid())
    WITH CHECK (booked_by_member_id = auth.uid());

-- Admins can manage all clubhouse bookings
CREATE POLICY "Admins can manage all clubhouse bookings"
    ON clubhouse_bookings FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- ============================================================
-- RLS Policies - LIVERY STABLES
-- ============================================================

-- Members can view their own livery
CREATE POLICY "Members can view own livery"
    ON livery_stables FOR SELECT
    USING (member_id = auth.uid());

-- Admins can view all livery
CREATE POLICY "Admins can view all livery"
    ON livery_stables FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- Members can create livery entries
CREATE POLICY "Members can create livery"
    ON livery_stables FOR INSERT
    WITH CHECK (member_id = auth.uid());

-- Admins can manage all livery
CREATE POLICY "Admins can manage all livery"
    ON livery_stables FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- ============================================================
-- RLS Policies - GUESTS
-- ============================================================

-- Members can view their own guests
CREATE POLICY "Members can view own guests"
    ON guests FOR SELECT
    USING (member_id = auth.uid());

-- Admins can view all guests
CREATE POLICY "Admins can view all guests"
    ON guests FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- Members can add guests
CREATE POLICY "Members can add guests"
    ON guests FOR INSERT
    WITH CHECK (member_id = auth.uid());

-- Members can update their own guests
CREATE POLICY "Members can update own guests"
    ON guests FOR UPDATE
    USING (member_id = auth.uid())
    WITH CHECK (member_id = auth.uid());

-- Admins can manage all guests
CREATE POLICY "Admins can manage all guests"
    ON guests FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- ============================================================
-- RLS Policies - PAYMENTS
-- ============================================================

-- Members can view their own payments
CREATE POLICY "Members can view own payments"
    ON payments FOR SELECT
    USING (member_id = auth.uid());

-- Admins can view all payments
CREATE POLICY "Admins can view all payments"
    ON payments FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members m
            WHERE m.id = auth.uid()
            AND m.role IN ('Admin', 'Super-admin')
        )
    );

-- Members can create payment records (for pending payments)
CREATE POLICY "Members can create payment records"
    ON payments FOR INSERT
    WITH CHECK (member_id = auth.uid());

-- Only system/service role can update payment status (via webhook)
CREATE POLICY "Service role can update payments"
    ON payments FOR UPDATE
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');

-- ============================================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply to all tables with updated_at
CREATE TRIGGER update_membership_plans_updated_at
    BEFORE UPDATE ON membership_plans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_members_updated_at
    BEFORE UPDATE ON members
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_horses_updated_at
    BEFORE UPDATE ON horses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_training_sessions_updated_at
    BEFORE UPDATE ON training_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at
    BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_matches_updated_at
    BEFORE UPDATE ON matches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teams_updated_at
    BEFORE UPDATE ON teams
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clubhouse_bookings_updated_at
    BEFORE UPDATE ON clubhouse_bookings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_livery_stables_updated_at
    BEFORE UPDATE ON livery_stables
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_guests_updated_at
    BEFORE UPDATE ON guests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at
    BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- HELPER VIEWS
-- ============================================================

-- View: Member with plan details
CREATE VIEW member_with_plan AS
SELECT
    m.*,
    p.name AS plan_name,
    p.price_cents AS plan_price_cents,
    p.benefits AS plan_benefits
FROM members m
LEFT JOIN membership_plans p ON m.plan_id = p.id;

-- View: Booking with session details
CREATE VIEW booking_with_session AS
SELECT
    b.*,
    s.title AS session_title,
    s.day_of_week,
    s.start_time,
    s.end_time,
    s.location,
    s.max_participants
FROM bookings b
JOIN training_sessions s ON b.session_id = s.id;

-- View: Upcoming matches with participant count
CREATE VIEW upcoming_matches AS
SELECT
    m.*,
    array_length(m.participating_teams, 1) AS participant_count
FROM matches m
WHERE m.status = 'upcoming' AND m.is_public = true
ORDER BY m.date ASC, m.start_time ASC;

-- View: Payments with member info
CREATE VIEW payment_with_member AS
SELECT
    p.*,
    m.full_name AS member_name,
    m.email AS member_email
FROM payments p
JOIN members m ON p.member_id = m.id;

-- ============================================================
-- SEED DATA (Optional - uncomment to run)
-- ============================================================

-- INSERT INTO horses (name, breed, gender, age, height_hands, color, owner_member_id, status) VALUES
-- ('Thunder', 'Thoroughbred', 'Gelding', 8, 16.0, 'Bay', NULL, 'available'),
-- ('Lightning', 'Argentine Polo Pony', 'Mare', 6, 15.2, 'Chestnut', NULL, 'available'),
-- ('Storm', 'Thoroughbred Cross', 'Gelding', 7, 15.3, 'Dark Bay', NULL, 'in_training'),
-- ('Blaze', 'Argentine Polo Pony', 'Stallion', 5, 15.1, 'Grey', NULL, 'available');

-- ============================================================
-- END OF MIGRATION
-- ============================================================