/**
 * Payment Initialization API for Belham Equestrian Centre Platform
 *
 * Creates Paystack transaction and returns authorization URL
 * Route: POST /api/payments/initialize
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { initializeTransaction, generateReference, PLAN_PRICES, CLUBHOUSE_PACKAGE_PRICES, LIVERY_MONTHLY_PRICES } from '@/lib/paystack';

// Supabase client (anon key for user context)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

// Supabase admin client for database writes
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

interface InitializePaymentRequest {
  type: 'membership' | 'booking' | 'match' | 'clubhouse' | 'livery';
  memberId: string;
  planName?: string;           // For membership
  sessionId?: string;          // For booking
  matchId?: string;            // For match
  packageName?: string;        // For clubhouse
  serviceType?: string;        // For livery
  horseId?: string;            // For livery/booking
  amountCents?: number;        // Override amount (in kobo)
  callbackUrl?: string;
  metadata?: Record<string, string>;
}

export async function POST(request: NextRequest) {
  try {
    const body: InitializePaymentRequest = await request.json();

    // Validate required fields
    if (!body.type || !body.memberId) {
      return NextResponse.json(
        { error: 'Missing required fields: type, memberId' },
        { status: 400 }
      );
    }

    // Verify member exists and is active
    const { data: member, error: memberError } = await supabaseAdmin
      .from('members')
      .select('id, email, full_name, role, is_active')
      .eq('id', body.memberId)
      .single();

    if (memberError || !member) {
      return NextResponse.json(
        { error: 'Member not found' },
        { status: 404 }
      );
    }

    if (!member.is_active) {
      return NextResponse.json(
        { error: 'Member account is inactive' },
        { status: 403 }
      );
    }

    // Determine amount based on payment type
    let amountCents = body.amountCents ?? 0;
    let description = '';
    let reference = generateReference(body.type, body.memberId);

    switch (body.type) {
      case 'membership':
        if (!body.planName) {
          return NextResponse.json(
            { error: 'planName required for membership payments' },
            { status: 400 }
          );
        }
        amountCents = PLAN_PRICES[body.planName as keyof typeof PLAN_PRICES];
        if (!amountCents) {
          return NextResponse.json(
            { error: 'Invalid membership plan' },
            { status: 400 }
          );
        }
        description = `Membership: ${body.planName}`;
        break;

      case 'booking':
        if (!body.sessionId) {
          return NextResponse.json(
            { error: 'sessionId required for booking payments' },
            { status: 400 }
          );
        }
        // Get session price (training sessions typically included in membership)
        // For now, assume free for members, paid for non-members
        amountCents = amountCents || 0;
        description = `Training session booking: ${body.sessionId}`;
        break;

      case 'match':
        if (!body.matchId) {
          return NextResponse.json(
            { error: 'matchId required for match payments' },
            { status: 400 }
          );
        }
        // Get match entry fee
        const { data: match } = await supabaseAdmin
          .from('matches')
          .select('entry_fee_cents, title')
          .eq('id', body.matchId)
          .single();

        if (match) {
          amountCents = match.entry_fee_cents;
          description = `Match entry: ${match.title}`;
        } else {
          amountCents = amountCents || 0;
          description = `Match entry: ${body.matchId}`;
        }
        break;

      case 'clubhouse':
        if (!body.packageName) {
          return NextResponse.json(
            { error: 'packageName required for clubhouse payments' },
            { status: 400 }
          );
        }
        amountCents = CLUBHOUSE_PACKAGE_PRICES[body.packageName as keyof typeof CLUBHOUSE_PACKAGE_PRICES] || 0;
        // Clubhouse requires 30% deposit
        amountCents = Math.round(amountCents * 0.3);
        description = `Clubhouse deposit: ${body.packageName}`;
        break;

      case 'livery':
        if (!body.serviceType || !body.horseId) {
          return NextResponse.json(
            { error: 'serviceType and horseId required for livery payments' },
            { status: 400 }
          );
        }
        amountCents = LIVERY_MONTHLY_PRICES[body.serviceType as keyof typeof LIVERY_MONTHLY_PRICES] || 0;
        description = `Livery: ${body.serviceType} for horse ${body.horseId}`;
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid payment type' },
          { status: 400 }
        );
    }

    // Create payment record in database
    const { error: paymentError } = await supabaseAdmin
      .from('payments')
      .insert({
        member_id: body.memberId,
        related_id: body.sessionId || body.matchId || body.planName || body.packageName || body.serviceType || '',
        related_type: body.type,
        amount_cents: amountCents,
        currency: 'NGN',
        payment_method: 'card', // Will be updated after Paystack callback
        status: 'pending',
        transaction_id: null,
        description,
      });

    if (paymentError) {
      console.error('Error creating payment record:', paymentError);
      return NextResponse.json(
        { error: 'Failed to create payment record' },
        { status: 500 }
      );
    }

    // Initialize Paystack transaction
    const { error: paystackError, data: paystackData } = await initializeTransaction({
      email: member.email,
      amount: amountCents,
      reference,
      callback_url: body.callbackUrl,
      metadata: {
        member_id: body.memberId,
        member_name: member.full_name,
        payment_type: body.type,
        description,
        ...body.metadata,
      },
    });

    if (paystackError || !paystackData) {
      // Clean up payment record on failure
      await supabaseAdmin
        .from('payments')
        .delete()
        .eq('member_id', body.memberId)
        .eq('description', description)
        .eq('status', 'pending');

      return NextResponse.json(
        { error: paystackError || 'Failed to initialize payment' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      authorizationUrl: paystackData.authorization_url,
      reference: paystackData.reference,
      accessCode: paystackData.access_code,
      amount: amountCents,
      currency: 'NGN',
    });
  } catch (error) {
    console.error('Payment initialization error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}