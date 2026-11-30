/**
 * Paystack Payment Integration for Belham Equestrian Centre Platform
 *
 * Handles transaction initialization, verification, and webhook processing
 * All amounts in kobo (₦ × 100) per PDF specification
 */

import { PaystackTransactionInit, PaystackTransactionVerify } from './supabase/types';

// Paystack configuration
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || 'sk_test_your_key';
const PAYSTACK_PUBLIC_KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || 'pk_test_your_key';
const PAYSTACK_BASE_URL = 'https://api.paystack.co';

interface PaystackInitResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    id: number;
    reference: string;
    amount: number;
    currency: string;
    status: 'success' | 'failed' | 'abandoned';
    paid_at: string | null;
    channel: string;
    bank: string | null;
    fees: number;
    metadata: Record<string, unknown>;
    customer: {
      email: string;
    };
  };
}

interface PaystackWebhookPayload {
  event: string;
  data: {
    id: number;
    reference: string;
    amount: number;
    currency: string;
    status: 'success' | 'failed' | 'abandoned';
    paid_at: string | null;
    channel: string;
    bank: string | null;
    metadata: Record<string, unknown>;
    customer: {
      email: string;
    };
  };
}

/**
 * Initialize a Paystack transaction
 * Returns authorization URL for redirect
 */
export async function initializeTransaction(
  params: PaystackTransactionInit
): Promise<{ error: string | null; data: PaystackInitResponse['data'] | null }> {
  try {
    const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: params.email,
        amount: params.amount, // Already in kobo
        reference: params.reference || `belham_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        callback_url: params.callback_url || `${process.env.NEXT_PUBLIC_APP_URL}/payment/callback`,
        metadata: params.metadata || {},
        channels: ['card', 'bank', 'ussd', 'qr', 'mobile_money', 'bank_transfer'],
      }),
    });

    const result: PaystackInitResponse = await response.json();

    if (!result.status) {
      return { error: result.message || 'Failed to initialize transaction', data: null };
    }

    return { error: null, data: result.data };
  } catch (error) {
    console.error('Paystack initialization error:', error);
    return { error: 'Network error initializing payment', data: null };
  }
}

/**
 * Verify a Paystack transaction by reference
 */
export async function verifyTransaction(
  reference: string
): Promise<{ error: string | null; data: PaystackVerifyResponse['data'] | null }> {
  try {
    const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/verify/${reference}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    const result: PaystackVerifyResponse = await response.json();

    if (!result.status) {
      return { error: result.message || 'Failed to verify transaction', data: null };
    }

    return { error: null, data: result.data };
  } catch (error) {
    console.error('Paystack verification error:', error);
    return { error: 'Network error verifying payment', data: null };
  }
}

/**
 * Get Paystack public key for frontend initialization
 */
export function getPublicKey(): string {
  return PAYSTACK_PUBLIC_KEY;
}

/**
 * Generate a unique payment reference
 */
export function generateReference(type: 'membership' | 'booking' | 'match' | 'livery' | 'clubhouse', memberId: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  return `BEL_${type.toUpperCase()}_${memberId.slice(0, 8)}_${timestamp}_${random}`;
}

/**
 * Verify webhook signature (for production use)
 * In production, validate the x-paystack-signature header
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string
): boolean {
  const crypto = require('crypto');
  const hash = crypto
    .createHmac('sha512', PAYSTACK_SECRET_KEY)
    .update(payload)
    .digest('hex');
  return hash === signature;
}

/**
 * Process Paystack webhook event
 * Call this from your webhook endpoint
 */
export async function processWebhook(
  payload: PaystackWebhookPayload
): Promise<{ error: string | null; processed: boolean }> {
  const { event, data } = payload;

  // Only process successful transactions
  if (event !== 'charge.success' || data.status !== 'success') {
    return { error: null, processed: false };
  }

  try {
    // Parse reference to determine payment type
    // Format: BEL_{TYPE}_{MEMBER_ID}_{TIMESTAMP}_{RANDOM}
    const referenceParts = data.reference.split('_');
    if (referenceParts.length < 3 || referenceParts[0] !== 'BEL') {
      console.warn('Unrecognized reference format:', data.reference);
      return { error: 'Invalid reference format', processed: false };
    }

    const paymentType = referenceParts[1].toLowerCase();
    const memberId = referenceParts[2];

    // In production, this would update the database
    // For now, return the parsed data for the caller to handle
    console.log('Payment verified:', {
      reference: data.reference,
      amount: data.amount, // in kobo
      currency: data.currency,
      type: paymentType,
      memberId,
      paidAt: data.paid_at,
      channel: data.channel,
      bank: data.bank,
    });

    return {
      error: null,
      processed: true,
    };
  } catch (error) {
    console.error('Webhook processing error:', error);
    return { error: 'Failed to process webhook', processed: false };
  }
}

/**
 * Paystack payment channels supported
 */
export const PAYSTACK_CHANNELS = [
  'card',
  'bank',
  'ussd',
  'qr',
  'mobile_money',
  'bank_transfer',
] as const;

/**
 * Format amount for display (kobo to Naira)
 */
export function formatAmount(kobo: number): string {
  const naira = kobo / 100;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(naira);
}

/**
 * Parse amount from Naira to kobo
 */
export function parseToKobo(naira: number): number {
  return Math.round(naira * 100);
}

/**
 * Supported payment plan prices (from PDF spec)
 * All in kobo
 */
export const PLAN_PRICES = {
  'Playing Member': 50000000,   // ₦500,000
  'Associate Member': 20000000, // ₦200,000
  'Student Member': 10000000,   // ₦100,000
} as const;

/**
 * Clubhouse package prices (from PDF spec)
 * All in kobo
 */
export const CLUBHOUSE_PACKAGE_PRICES = {
  'Bistro only': 5000000,     // ₦50,000
  'Long Room': 15000000,      // ₦150,000
  'Full Venue': 50000000,     // ₦500,000
  'Custom': 0,
} as const;

/**
 * Livery monthly prices (example values - to be configured)
 * All in kobo
 */
export const LIVERY_MONTHLY_PRICES = {
  Full: 20000000,    // ₦200,000/month
  Part: 12000000,    // ₦120,000/month
  Box: 8000000,      // ₦80,000/month
  Tracing: 3000000,  // ₦30,000/month
} as const;