'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, Payment, PaymentStatus, PaymentType } from '@/lib/supabase/types';

interface PaymentsPageState {
  payments: (Payment & { member_name?: string; member_email?: string })[];
  loading: boolean;
  searchQuery: string;
  statusFilter: string;
  typeFilter: string;
  currentPage: number;
  totalPages: number;
}

const ITEMS_PER_PAGE = 15;

export default function AdminPaymentsPage() {
  const [state, setState] = useState<PaymentsPageState>({
    payments: [],
    loading: true,
    searchQuery: '',
    statusFilter: '',
    typeFilter: '',
    currentPage: 1,
    totalPages: 1,
  });

  useEffect(() => {
    loadData();
  }, [state.currentPage, state.searchQuery, state.statusFilter, state.typeFilter]);

  const loadData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));

      const member = await getCurrentUser();
      if (!member || (member.role !== 'Admin' && member.role !== 'Super-admin')) {
        window.location.href = '/member/dashboard';
        return;
      }

      let query = supabase
        .from('payments')
        .select(`
          *,
          members!inner(full_name, email)
        `, { count: 'exact' })
        .order('created_at', { ascending: false });

      if (state.searchQuery) {
        query = query.or(`description.ilike.%${state.searchQuery}%,members.full_name.ilike.%${state.searchQuery}%,members.email.ilike.%${state.searchQuery}%`);
      }
      if (state.statusFilter) {
        query = query.eq('status', state.statusFilter);
      }
      if (state.typeFilter) {
        query = query.eq('payment_type', state.typeFilter);
      }

      const from = (state.currentPage - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        console.error('Error fetching payments:', error);
        return;
      }

      const paymentsWithMember = (data || []).map(p => ({
        ...p,
        member_name: (p as any).members?.full_name,
        member_email: (p as any).members?.email,
      }));

      setState(prev => ({
        ...prev,
        payments: paymentsWithMember,
        totalPages: Math.ceil((count || 0) / ITEMS_PER_PAGE),
        loading: false,
      }));
    } catch (error) {
      console.error('Error loading payments:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const handleVerifyPayment = async (paymentId: string) => {
    const { error } = await supabase
      .from('payments')
      .update({
        status: 'completed',
        verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', paymentId);

    if (error) {
      alert('Failed to verify payment: ' + error.message);
      return;
    }
    loadData();
  };

  const handleMarkFailed = async (paymentId: string) => {
    if (!confirm('Mark this payment as failed?')) return;

    const { error } = await supabase
      .from('payments')
      .update({
        status: 'failed',
        updated_at: new Date().toISOString()
      })
      .eq('id', paymentId);

    if (error) {
      alert('Failed to update payment: ' + error.message);
      return;
    }
    loadData();
  };

  const handleRefund = async (paymentId: string) => {
    if (!confirm('Process refund for this payment?')) return;

    const { error } = await supabase
      .from('payments')
      .update({
        status: 'refunded',
        updated_at: new Date().toISOString()
      })
      .eq('id', paymentId);

    if (error) {
      alert('Failed to process refund: ' + error.message);
      return;
    }
    loadData();
  };

  const formatCurrency = (amount: number) => {
    return `₦${(amount / 100).toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status: PaymentStatus) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'pending':
        return 'bg-amber-100 text-amber-700';
      case 'failed':
        return 'bg-red-100 text-red-700';
      case 'refunded':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusActions = (status: PaymentStatus) => {
    switch (status) {
      case 'pending':
        return [
          { label: 'Verify', action: 'verify', color: 'text-green-600 hover:text-green-700' },
          { label: 'Mark Failed', action: 'failed', color: 'text-red-600 hover:text-red-700' },
        ];
      case 'completed':
        return [
          { label: 'Refund', action: 'refund', color: 'text-blue-600 hover:text-blue-700' },
        ];
      case 'failed':
        return [
          { label: 'Retry', action: 'verify', color: 'text-primary-600 hover:text-primary-700' },
        ];
      default:
        return [];
    }
  };

  const paymentTypes: PaymentType[] = ['membership', 'session', 'livery', 'guest_pass', 'event', 'merchandise', 'other'];
  const statuses: PaymentStatus[] = ['pending', 'completed', 'failed', 'refunded'];

  if (state.loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-primary-900">Payment Management</h1>
          <p className="mt-2 text-gray-600">View and manage all platform payments</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-3xl font-bold text-primary-900 mt-1">
            {formatCurrency(
              state.payments
                .filter(p => p.status === 'completed')
                .reduce((sum, p) => sum + p.amount_cents, 0)
            )}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <p className="text-sm text-gray-500">Pending</p>
          <p className="text-3xl font-bold text-amber-600 mt-1">
            {state.payments.filter(p => p.status === 'pending').length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <p className="text-sm text-gray-500">Completed</p>
          <p className="text-3xl font-bold text-green-600 mt-1">
            {state.payments.filter(p => p.status === 'completed').length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <p className="text-sm text-gray-500">Failed/Refunded</p>
          <p className="text-3xl font-bold text-red-600 mt-1">
            {state.payments.filter(p => p.status === 'failed' || p.status === 'refunded').length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-6 border border-gray-100 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              type="text"
              placeholder="Search by name, email, description..."
              value={state.searchQuery}
              onChange={e => setState(prev => ({ ...prev, searchQuery: e.target.value, currentPage: 1 }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={state.statusFilter}
              onChange={e => setState(prev => ({ ...prev, statusFilter: e.target.value, currentPage: 1 }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              {statuses.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Type</label>
            <select
              value={state.typeFilter}
              onChange={e => setState(prev => ({ ...prev, typeFilter: e.target.value, currentPage: 1 }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Types</option>
              {paymentTypes.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1).replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => setState(prev => ({ ...prev, searchQuery: '', statusFilter: '', typeFilter: '', currentPage: 1 }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {state.payments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reference</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {state.payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{payment.description || 'Payment'}</p>
                      {payment.metadata && Object.keys(payment.metadata).length > 0 && (
                        <p className="text-xs text-gray-500">
                          {JSON.stringify(payment.metadata).slice(0, 50)}...
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{payment.member_name || 'Unknown'}</p>
                        <p className="text-sm text-gray-500">{payment.member_email || payment.member_id}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-xs font-medium bg-secondary-100 text-secondary-700 rounded-full">
                        {payment.payment_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-primary-900">
                      {formatCurrency(payment.amount_cents)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(payment.status)}`}>
                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-700 text-sm">{formatDate(payment.created_at)}</td>
                    <td className="px-6 py-4 font-mono text-sm text-gray-500">
                      {payment.paystack_reference || payment.reference || '—'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {getStatusActions(payment.status).map(action => (
                          <button
                            key={action.action}
                            onClick={() => {
                              if (action.action === 'verify') handleVerifyPayment(payment.id);
                              else if (action.action === 'failed') handleMarkFailed(payment.id);
                              else if (action.action === 'refund') handleRefund(payment.id);
                            }}
                            className={`text-sm font-medium ${action.color}`}
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No payments found</h3>
            <p className="text-gray-500">Try adjusting your filters</p>
          </div>
        )}

        {/* Pagination */}
        {state.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {(state.currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(state.currentPage * ITEMS_PER_PAGE, state.payments.length)} of {state.totalPages * ITEMS_PER_PAGE} payments
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setState(prev => ({ ...prev, currentPage: prev.currentPage - 1 }))}
                disabled={state.currentPage === 1}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              <span className="px-4 py-2 text-sm text-gray-700">
                Page {state.currentPage} of {state.totalPages}
              </span>
              <button
                onClick={() => setState(prev => ({ ...prev, currentPage: prev.currentPage + 1 }))}
                disabled={state.currentPage === state.totalPages}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}