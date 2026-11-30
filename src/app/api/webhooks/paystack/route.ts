/**
 * Paystack Webhook Handler for Belham Equestrian Centre Platform
 *
 * Receives and processes Paystack webhook events for payment verification
 * Route: POST /api/webhooks/paystack
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { processWebhook, verifyWebhookSignature } from '@/lib/paystack';

// Supabase admin client for database updates (service role key)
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

export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const rawBody = await request.text();

    // Verify webhook signature in production
    const signature = request.headers.get('x-paystack-signature');
    if (signature && process.env.PAYSTACK_SECRET_KEY) {
      const isValid = verifyWebhookSignature(rawBody, signature);
      if (!isValid) {
        console.error('Invalid Paystack webhook signature');
        return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
      }
    }

    // Parse JSON payload
    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    // Process the webhook
    const { error, processed } = await processWebhook(payload);

    if (error) {
      console.error('Webhook processing error:', error);
      return NextResponse.json({ error }, { status: 500 });
    }

    if (!processed) {
      // Event not processed (e.g., not a successful charge)
      return NextResponse.json({ received: true, processed: false });
    }

    // Handle successful payment - update database
    const { data: paymentData } = payload;
    const reference = paymentData.reference;

    // Parse reference: BEL_{TYPE}_{MEMBER_ID}_{TIMESTAMP}_{RANDOM}
    const referenceParts = reference.split('_');
    if (referenceParts.length < 3 || referenceParts[0] !== 'BEL') {
      console.warn('Unrecognized reference format:', reference);
      return NextResponse.json({ received: true, processed: true });
    }

    const paymentType = referenceParts[1].toLowerCase();
    const memberId = referenceParts[2];
    const amountKobo = paymentData.amount;
    const channel = paymentData.channel;
    const paidAt = paymentData.paid_at;
    const bank = paymentData.bank;

    try {
      // Update payment record in database
      const { error: updateError } = await supabaseAdmin
        .from('payments')
        .update({
          status: 'completed',
          transaction_id: paymentData.id.toString(),
          paid_at: paidAt,
          payment_method: channel as 'card' | 'bank_transfer' | 'USSD' | 'cash' | 'instalment',
          description: `Payment via ${channel}${bank ? ` (${bank})` : ''}`,
        })
        .eq('member_id', memberId)
        .eq('transaction_id', null) // Only update pending payments
        .like('description', `%${paymentType}%`);

      if (updateError) {
        console.error('Error updating payment record:', updateError);
      }

      // Handle specific payment types
      switch (paymentType) {
        case 'membership':
          await handleMembershipPayment(memberId, amountKobo);
          break;
        case 'booking':
          await handleBookingPayment(memberId, amountKobo, reference);
          break;
        case 'match':
          await handleMatchPayment(memberId, amountKobo, reference);
          break;
        case 'clubhouse':
          await handleClubhousePayment(memberId, amountKobo, reference);
          break;
        case 'livery':
          await handleLiveryPayment(memberId, amountKobo, reference);
          break;
      }

      console.log(`Payment processed: ${reference} for member ${memberId}`);
    } catch (dbError) {
      console.error('Database update error:', dbError);
      // Don't fail the webhook - log and continue
    }

    return NextResponse.json({ received: true, processed: true });
  } catch (error) {
    console.error('Webhook handler error:', error);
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
  // Find the membership plan based on amount
  const { data: plans } = await supabaseAdmin
    .from('membership_plans')
    .select('id, name')
    .eq('price_cents', amountKobo)
    .eq('is_active', true);

  if (plans && plans.length > 0) {
    const plan = plans[0];

    // Update member's plan
    await supabaseAdmin
      .from('members')
      .update({
        plan_id: plan.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', memberId);

    console.log(`Member ${memberId} upgraded to ${plan.name}`);
  }
}

async function handleBookingPayment(memberId: string, amountKobo: number, reference: string) {
  // Find and update the booking payment status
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

    console.log(`Booking ${booking.id} confirmed for member ${memberId}`);
  }
}

async function handleMatchPayment(memberId: string, amountKobo: number, reference: string) {
  // Find and update the match registration payment status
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

    // Also update match participating_teams if needed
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

    console.log(`Match registration ${booking.id} confirmed for member ${memberId}`);
  }
}

async function handleClubhousePayment(memberId: string, amountKobo: number, reference: string) {
  // Find and update the clubhouse booking payment status
  const { data: bookings } = await supabaseAdmin
    .from('clubhouse_bookings')
    .select('id')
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

    console.log(`Clubhouse booking ${booking.id} deposit confirmed for member ${memberId}`);
  }
}

async function handleLiveryPayment(memberId: string, amountKobo: number, reference: string) {
  // Find and update the livery payment
  // Livery payments might be recurring - for now just log
  console.log(`Livery payment of ${amountKobo} kobo for member ${memberId}`);

  // Could update livery_stables status or create a payment record
  const { data: livery } = await supabaseAdmin
    .from('livery_stables')
    .select('id, monthly_price_cents')
    .eq('member_id', memberId)
    .eq('monthly_price_cents', amountKobo)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  if (livery && livery.length > 0) {
    // Payment received for active livery
    console.log(`Livery payment confirmed for ${livery[0].id}`);
  }
}