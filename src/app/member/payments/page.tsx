'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser as supabase, getCurrentUser, initializePayment, verifyPayment } from '@/lib/supabase-browser';
import { Member, Payment } from '@/lib/supabase/types';
import { PLANS } from '@/lib/paystack';

interface PaymentsPageData {
  member: Member | null;
  payments: Payment[];
  loading: boolean;
  activeTab: 'history' | 'membership' | 'other';
}

export default function MemberPaymentsPage() {
  const [data, setData] = useState<PaymentsPageData>({
    member: null,
    payments: [],
    loading: true,
    activeTab: 'history',
  });

  const [payingFor, setPayingFor] = useState<{
    type: 'membership_renewal' | 'session_booking' | 'match_registration' | 'livery' | 'clubhouse' | 'guest_pass';
    referenceId?: string;
    amount?: number;
  } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setData(prev => ({ ...prev, loading: true }));

      const member = await getCurrentUser();
      if (!member) {
        window.location.href = '/login';
        return;
      }

      const { data: payments, error } = await supabase
        .from('payments')
        .select('*')
        .eq('member_id', member.id)
        .order('created_at', { ascending: false });

      if (error) console.error('Error fetching payments:', error);

      setData({
        member,
        payments: payments || [],
        loading: false,
        activeTab: 'history',
      });
    } catch (error) {
      console.error('Error loading payments:', error);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  const handleMembershipRenewal = async (planId: string) => {
    if (!data.member) return;

    const plan = PLANS.find(p => p.id === planId);
    if (!plan) return;

    const { error, data: paymentData } = await initializePayment({
      member_id: data.member.id,
      amount: plan.price,
      payment_type: 'membership_renewal',
      reference_id: planId,
      email: data.member.email,
      full_name: data.member.full_name,
      phone: data.member.phone,
    });

    if (error) {
      alert(error);
      return;
    }

    // Redirect to Paystack
    if (paymentData?.authorization_url) {
      window.location.href = paymentData.authorization_url;
    }
  };

  const handleBuyGuestPass = async () => {
    if (!data.member) return;

    const { error, data: paymentData } = await initializePayment({
      member_id: data.member.id,
      amount: 2500000, // ₦25,000
      payment_type: 'guest_pass',
      reference_id: 'day_pass',
      email: data.member.email,
      full_name: data.member.full_name,
      phone: data.member.phone,
    });

    if (error) {
      alert(error);
      return;
    }

    if (paymentData?.authorization_url) {
      window.location.href = paymentData.authorization_url;
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount: number) => {
    return `₦${(amount / 100).toLocaleString()}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'pending': return 'bg-amber-100 text-amber-700';
      case 'failed': return 'bg-red-100 text-red-700';
      case 'refunded': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      membership_fee: 'Membership Fee',
      membership_renewal: 'Membership Renewal',
      session_booking: 'Session Booking',
      match_registration: 'Match Registration',
      livery_fee: 'Livery Fee',
      clubhouse_booking: 'Clubhouse Booking',
      guest_pass: 'Guest Pass',
      other: 'Other',
    };
    return labels[type] || type;
  };

  if (data.loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!data.member) return null;

  // Filter payments by tab
  const membershipPayments = data.payments.filter(p =>
    ['membership_fee', 'membership_renewal'].includes(p.payment_type)
  );
  const otherPayments = data.payments.filter(p =>
    !['membership_fee', 'membership_renewal'].includes(p.payment_type)
  );

  const currentPayments = data.activeTab === 'history'
    ? data.payments
    : data.activeTab === 'membership'
    ? membershipPayments
    : otherPayments;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-primary-900">Payments & Billing</h1>
          <p className="mt-2 text-gray-600">View payment history and manage billing</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleBuyGuestPass}
            className="bg-secondary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-secondary-700 transition-colors"
          >
            Buy Guest Pass (₦25,000)
          </button>
        </div>
      </div>

      {/* Membership Status Card */}
      <div className="mb-8 bg-white rounded-xl p-6 border border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-primary-900">Current Membership</h2>
            <p className="mt-1 text-gray-600">
              {data.member.membership_plan
                ? `${data.member.membership_plan.charAt(0).toUpperCase() + data.member.membership_plan.slice(1)} Member`
                : 'No active membership'}
            </p>
            {data.member.membership_expires_at && (
              <p className="mt-1 text-sm text-gray-500">
                Expires: {formatDate(data.member.membership_expires_at)}
              </p>
            )}
          </div>
          <div className="flex gap-3">
            {PLANS.map(plan => (
              <button
                key={plan.id}
                onClick={() => handleMembershipRenewal(plan.id)}
                className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                Renew {plan.name} ({formatCurrency(plan.price)}/yr)
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-8" aria-label="Payment tabs">
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'history' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'history'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            All Payments ({data.payments.length})
          </button>
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'membership' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'membership'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Membership ({membershipPayments.length})
          </button>
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'other' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'other'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Other ({otherPayments.length})
          </button>
        </nav>
      </div>

      {/* Payments List */}
      {currentPayments.length > 0 ? (
        <div className="space-y-4">
          {currentPayments.map((payment, index) => (
            <div
              key={payment.id}
              className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-2">
                  <h3 className="font-bold text-primary-900">{getTypeLabel(payment.payment_type)}</h3>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(payment.status)}`}>
                    {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                  </span>
                  {payment.payment_method && (
                    <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                      {payment.payment_method.replace('_', ' ').toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {formatDate(payment.created_at)}
                  </span>
                  {payment.reference && (
                    <span className="font-mono text-xs bg-gray-50 px-2 py-0.5 rounded">
                      {payment.reference}
                    </span>
                  )}
                  {payment.payment_type === 'session_booking' && payment.reference_id && (
                    <span>Session: {payment.reference_id}</span>
                  )}
                  {payment.payment_type === 'match_registration' && payment.reference_id && (
                    <span>Match: {payment.reference_id}</span>
                  )}
                </div>

                {payment.description && (
                  <p className="mt-2 text-sm text-gray-500">{payment.description}</p>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm text-gray-500">Amount</p>
                  <p className={`font-bold text-lg ${payment.status === 'completed' ? 'text-green-600' : 'text-primary-900'}`}>
                    {formatCurrency(payment.amount)}
                  </p>
                </div>
                {payment.status === 'pending' && payment.payment_type !== 'membership_fee' && (
                  <button className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors">
                    Complete Payment
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl p-12 text-center">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No payments found</h3>
          <p className="text-gray-500">
            {data.activeTab === 'history'
              ? 'Your payment history will appear here'
              : data.activeTab === 'membership'
              ? 'No membership payments yet'
              : 'No other payments yet'}
          </p>
        </div>
      )}

      {/* Payment Methods Info */}
      <div className="mt-10">
        <h2 className="text-2xl font-bold text-primary-900 mb-6">Accepted Payment Methods</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl p-6 border border-gray-100 text-center">
            <svg className="w-12 h-12 text-primary-500 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            <h3 className="font-bold text-primary-900">Card Payments</h3>
            <p className="mt-2 text-sm text-gray-600">Visa, Mastercard, Verve</p>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-100 text-center">
            <svg className="w-12 h-12 text-primary-500 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <h3 className="font-bold text-primary-900">Bank Transfer</h3>
            <p className="mt-2 text-sm text-gray-600">Direct bank deposit</p>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-100 text-center">
            <svg className="w-12 h-12 text-primary-500 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            <h3 className="font-bold text-primary-900">USSD</h3>
            <p className="mt-2 text-sm text-gray-600">Dial *737*50*amount#</p>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-100 text-center">
            <svg className="w-12 h-12 text-primary-500 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="font-bold text-primary-900">Instalment Plans</h3>
            <p className="mt-2 text-sm text-gray-600">Flexible payment options</p>
          </div>
        </div>
      </div>
    </div>
  );
}