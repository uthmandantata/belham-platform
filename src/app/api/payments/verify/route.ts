/**
 * Payment Verification API for Belham Equestrian Centre Platform
 *
 * Verifies Paystack transaction status and updates database
 * Route: POST /api/payments/verify
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyTransaction, generateReference } from '@/lib/paystack';

// Supabase admin client
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

interface VerifyPaymentRequest {
  reference: string;
  memberId: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: VerifyPaymentRequest = await request.json();

    if (!body.reference || !body.memberId) {
      return NextResponse.json(
        { error: 'Missing required fields: reference, memberId' },
        { status: 400 }
      );
    }

    // Verify with Paystack
    const { error: verifyError, data: transaction } = await verifyTransaction(body.reference);

    if (verifyError || !transaction) {
      return NextResponse.json(
        { error: verifyError || 'Transaction not found' },
        { status: 404 }
      );
    }

    // Check transaction status
    if (transaction.status !== 'success') {
      // Update payment record as failed
      await supabaseAdmin
        .from('payments')
        .update({
          status: 'failed',
          transaction_id: transaction.id.toString(),
          paid_at: transaction.paid_at,
        })
        .eq('member_id', body.memberId)
        .eq('description', `%${body.reference}%`);

      return NextResponse.json({
        success: false,
        status: transaction.status,
        message: 'Payment was not successful',
      });
    }

    // Payment successful - update database
    const amountKobo = transaction.amount;
    const reference = transaction.reference;

    // Parse reference to determine payment type
    const referenceParts = reference.split('_');
    if (referenceParts.length < 3 || referenceParts[0] !== 'BEL') {
      console.warn('Unrecognized reference format:', reference);
      return NextResponse.json(
        { error: 'Invalid reference format' },
        { status: 400 }
      );
    }

    const paymentType = referenceParts[1].toLowerCase();
    const memberId = referenceParts[2];

    // Verify member ID matches
    if (memberId !== body.memberId) {
      return NextResponse.json(
        { error: 'Member ID mismatch' },
        { status: 400 }
      );
    }

    // Update payment record
    await supabaseAdmin
      .from('payments')
      .update({
        status: 'completed',
        transaction_id: transaction.id.toString(),
        paid_at: transaction.paid_at,
        payment_method: transaction.channel as 'card' | 'bank_transfer' | 'USSD' | 'cash' | 'instalment',
        description: `Payment via ${transaction.channel}${transaction.bank ? ` (${transaction.bank})` : ''}`,
      })
      .eq('member_id', memberId)
      .eq('description', `%${reference}%`);

    // Handle specific payment types
    let result: Record<string, unknown> = { success: true };

    switch (paymentType) {
      case 'membership':
        result = await handleMembershipPayment(memberId, amountKobo);
        break;
      case 'booking':
        result = await handleBookingPayment(memberId, amountKobo, reference);
        break;
      case 'match':
        result = await handleMatchPayment(memberId, amountKobo, reference);
        break;
      case 'clubhouse':
        result = await handleClubhousePayment(memberId, amountKobo, reference);
        break;
      case 'livery':
        result = await handleLiveryPayment(memberId, amountKobo, reference);
        break;
    }

    return NextResponse.json({
      success: true,
      transaction: {
        reference: transaction.reference,
        amount: transaction.amount,
        currency: transaction.currency,
        status: transaction.status,
        paid_at: transaction.paid_at,
        channel: transaction.channel,
      },
      ...result,
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// ============================================================
// Payment Type Handlers
// ============================================================

async function handleMembershipPayment(memberId: string, amountKobo: number) {
  const { data: plans } = await supabaseAdmin
    .from('membership_plans')
    .select('id, name')
    .eq('price_cents', amountKobo)
    .eq('is_active', true);

  if (plans && plans.length > 0) {
    const plan = plans[0];

    await supabaseAdmin
      .from('members')
      .update({
        plan_id: plan.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', memberId);

    return { membershipActivated: true, plan: plan.name };
  }

  return { membershipActivated: false };
}

async function handleBookingPayment(memberId: string, amountKobo: number, reference: string) {
  const { data: bookings } = await supabaseAdmin
    .from('bookings')
    .select('id, session_id')
    .eq('member_id', memberId)
    .eq('payment_status', 'pending')
    .eq('amount_cents', amountKobo)
    .order('created_at', { ascending: false })
    .limit(1);

  if (bookings && bookings.length > 0) {
    const booking = bookings[0];

    await supabaseAdmin
      .from('bookings')
      .update({
        payment_status: 'paid',
        status: 'confirmed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', booking.id);

    return { bookingConfirmed: true, bookingId: booking.id };
  }

  return { bookingConfirmed: false };
}

async function handleMatchPayment(memberId: string, amountKobo: number, reference: string) {
  const { data: bookings } = await supabaseAdmin
    .from('bookings')
    .select('id, session_id')
    .eq('member_id', memberId)
    .eq('payment_status', 'pending')
    .eq('amount_cents', amountKobo)
    .order('created_at', { ascending: false })
    .limit(1);

  if (bookings && bookings.length > 0) {
    const booking = bookings[0];

    await supabaseAdmin
      .from('bookings')
      .update({
        payment_status: 'paid',
        status: 'confirmed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', booking.id);

    // Add to match participating teams
    const { data: match } = await supabaseAdmin
      .from('matches')
      .select('participating_teams')
      .eq('id', booking.session_id)
      .single();

    if (match && !match.participating_teams.includes(memberId)) {
      await supabaseAdmin
        .from('matches')
        .update({
          participating_teams: [...match.participating_teams, memberId],
          updated_at: new Date().toISOString(),
        })
        .eq('id', booking.session_id);
    }

    return { matchRegistered: true, bookingId: booking.id };
  }

  return { matchRegistered: false };
}

async function handleClubhousePayment(memberId: string, amountKobo: number, reference: string) {
  const { data: bookings } = await supabaseAdmin
    .from('clubhouse_bookings')
    .select('id, final_balance_cents')
    .eq('booked_by_member_id', memberId)
    .eq('deposit_paid_cents', amountKobo)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1);

  if (bookings && bookings.length > 0) {
    const booking = bookings[0];

    await supabaseAdmin
      .from('clubhouse_bookings')
      .update({
        status: 'confirmed',
        deposit_paid_cents: amountKobo,
        updated_at: new Date().toISOString(),
      })
      .eq('id', booking.id);

    return { clubhouseConfirmed: true, bookingId: booking.id, balanceRemaining: booking.final_balance_cents };
  }

  return { clubhouseConfirmed: false };
}

async function handleLiveryPayment(memberId: string, amountKobo: number, reference: string) {
  // Livery payments could be monthly recurring
  const { data: livery } = await supabaseAdmin
    .from('livery_stables')
    .select('id, monthly_price_cents')
    .eq('member_id', memberId)
    .eq('monthly_price_cents', amountKobo)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  if (livery && livery.length > 0) {
    return { liveryPaymentConfirmed: true, liveryId: livery[0].id };
  }

  return { liveryPaymentConfirmed: false };
}