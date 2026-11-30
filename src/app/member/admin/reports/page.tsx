'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, Payment, PaymentStatus, PaymentType } from '@/lib/supabase/types';

interface ReportsPageState {
  loading: boolean;
  dateRange: 'week' | 'month' | 'quarter' | 'year';
  customStartDate: string;
  customEndDate: string;
  memberStats: {
    total: number;
    active: number;
    newThisPeriod: number;
    byRole: Record<string, number>;
  };
  paymentStats: {
    totalRevenue: number;
    totalTransactions: number;
    byType: Record<PaymentType, { count: number; amount: number }>;
    byStatus: Record<PaymentStatus, { count: number; amount: number }>;
    dailyRevenue: { date: string; amount: number }[];
  };
  eventStats: {
    total: number;
    upcoming: number;
    completed: number;
    totalRegistrations: number;
  };
  liveryStats: {
    active: number;
    totalRevenue: number;
    byType: Record<string, number>;
  };
  exportData: {
    members: any[];
    payments: any[];
    events: any[];
  };
}

const DATE_RANGE_OPTIONS = [
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'Last 30 Days' },
  { value: 'quarter', label: 'Last 90 Days' },
  { value: 'year', label: 'Last 365 Days' },
];

export default function AdminReportsPage() {
  const [state, setState] = useState<ReportsPageState>({
    loading: true,
    dateRange: 'month',
    customStartDate: '',
    customEndDate: '',
    memberStats: { total: 0, active: 0, newThisPeriod: 0, byRole: {} },
    paymentStats: {
      totalRevenue: 0,
      totalTransactions: 0,
      byType: {} as Record<PaymentType, { count: number; amount: number }>,
      byStatus: {} as Record<PaymentStatus, { count: number; amount: number }>,
      dailyRevenue: [],
    },
    eventStats: { total: 0, upcoming: 0, completed: 0, totalRegistrations: 0 },
    liveryStats: { active: 0, totalRevenue: 0, byType: {} },
    exportData: { members: [], payments: [], events: [] },
  });

  useEffect(() => {
    loadReports();
  }, [state.dateRange, state.customStartDate, state.customEndDate]);

  const getDateFilter = () => {
    const now = new Date();
    let startDate: Date;

    if (state.customStartDate && state.customEndDate) {
      return {
        start: state.customStartDate,
        end: state.customEndDate,
      };
    }

    switch (state.dateRange) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'quarter':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
    }

    return {
      start: startDate.toISOString().split('T')[0],
      end: now.toISOString().split('T')[0],
    };
  };

  const loadReports = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));

      const member = await getCurrentUser();
      if (!member || (member.role !== 'Admin' && member.role !== 'Super-admin')) {
        window.location.href = '/member/dashboard';
        return;
      }

      const { start, end } = getDateFilter();

      // Fetch all data in parallel
      const [
        membersResult,
        paymentsResult,
        matchesResult,
        liveryResult,
        bookingsResult,
      ] = await Promise.all([
        supabase.from('members').select('id, role, is_active, created_at'),
        supabase
          .from('payments')
          .select('id, amount_cents, status, payment_type, created_at, metadata')
          .gte('created_at', start)
          .lte('created_at', end + 'T23:59:59'),
        supabase.from('matches').select('id, status, date').gte('date', start).lte('date', end),
        supabase.from('livery_stables').select('id, status, stable_type, monthly_fee_cents, start_date'),
        supabase.from('session_bookings').select('id, status, created_at').gte('created_at', start).lte('created_at', end + 'T23:59:59'),
      ]);

      const members = membersResult.data || [];
      const payments = paymentsResult.data || [];
      const matches = matchesResult.data || [];
      const livery = liveryResult.data || [];
      const bookings = bookingsResult.data || [];

      // Member Stats
      const byRole: Record<string, number> = {};
      members.forEach(m => {
        byRole[m.role] = (byRole[m.role] || 0) + 1;
      });

      const newThisPeriod = members.filter(m => m.created_at >= start).length;

      // Payment Stats
      const completedPayments = payments.filter(p => p.status === 'completed');
      const totalRevenue = completedPayments.reduce((sum, p) => sum + (p.amount_cents || 0), 0);

      const byType: Record<PaymentType, { count: number; amount: number }> = {
        membership: { count: 0, amount: 0 },
        session: { count: 0, amount: 0 },
        livery: { count: 0, amount: 0 },
        guest_pass: { count: 0, amount: 0 },
        event: { count: 0, amount: 0 },
        merchandise: { count: 0, amount: 0 },
        other: { count: 0, amount: 0 },
      };

      const byStatus: Record<PaymentStatus, { count: number; amount: number }> = {
        pending: { count: 0, amount: 0 },
        completed: { count: 0, amount: 0 },
        failed: { count: 0, amount: 0 },
        refunded: { count: 0, amount: 0 },
      };

      payments.forEach(p => {
        const type = p.payment_type as PaymentType;
        const status = p.status as PaymentStatus;
        byType[type] = byType[type] || { count: 0, amount: 0 };
        byType[type].count++;
        byType[type].amount += p.amount_cents || 0;
        byStatus[status] = byStatus[status] || { count: 0, amount: 0 };
        byStatus[status].count++;
        byStatus[status].amount += p.amount_cents || 0;
      });

      // Daily revenue for chart
      const dailyMap: Record<string, number> = {};
      completedPayments.forEach(p => {
        const date = p.created_at.split('T')[0];
        dailyMap[date] = (dailyMap[date] || 0) + (p.amount_cents || 0);
      });
      const dailyRevenue = Object.entries(dailyMap)
        .map(([date, amount]) => ({ date, amount }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // Event Stats
      const eventRegistrations = matches.reduce((sum, m) => sum + (m as any).participating_teams?.length || 0, 0);

      // Livery Stats
      const activeLivery = livery.filter(l => l.status === 'active');
      const liveryRevenue = activeLivery.reduce((sum, l) => sum + (l.monthly_fee_cents || 0), 0);
      const liveryByType: Record<string, number> = {};
      activeLivery.forEach(l => {
        liveryByType[l.stable_type] = (liveryByType[l.stable_type] || 0) + 1;
      });

      // Export data
      const { data: exportMembers } = await supabase.from('members').select('*').order('created_at', { ascending: false });
      const { data: exportPayments } = await supabase.from('payments').select('*').order('created_at', { ascending: false });
      const { data: exportEvents } = await supabase.from('matches').select('*').order('date', { ascending: false });

      setState(prev => ({
        ...prev,
        memberStats: { total: members.length, active: members.filter(m => m.is_active).length, newThisPeriod, byRole },
        paymentStats: { totalRevenue, totalTransactions: payments.length, byType, byStatus, dailyRevenue },
        eventStats: { total: matches.length, upcoming: matches.filter(m => m.status === 'upcoming').length, completed: matches.filter(m => m.status === 'completed').length, totalRegistrations: eventRegistrations },
        liveryStats: { active: activeLivery.length, totalRevenue: liveryRevenue, byType: liveryByType },
        exportData: {
          members: exportMembers || [],
          payments: exportPayments || [],
          events: exportEvents || [],
        },
        loading: false,
      }));
    } catch (error) {
      console.error('Error loading reports:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const formatCurrency = (amount: number) => {
    return `₦${(amount / 100).toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const downloadCSV = (data: any[], filename: string) => {
    if (data.length === 0) return;
    const headers = Object.keys(data[0]);
    const csv = [
      headers.join(','),
      ...data.map(row => headers.map(h => JSON.stringify(row[h] ?? '')).join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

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
          <h1 className="text-3xl font-bold text-primary-900">Reports & Analytics</h1>
          <p className="mt-2 text-gray-600">Platform insights and data exports</p>
        </div>
        <div className="flex items-center gap-4">
          <select
            value={state.dateRange}
            onChange={e => setState(prev => ({ ...prev, dateRange: e.target.value as any, customStartDate: '', customEndDate: '' }))}
            className="px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            {DATE_RANGE_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
          <div className="flex gap-2">
            <input
              type="date"
              value={state.customStartDate}
              onChange={e => setState(prev => ({ ...prev, customStartDate: e.target.value }))}
              className="px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <span className="flex items-center text-gray-500">to</span>
            <input
              type="date"
              value={state.customEndDate}
              onChange={e => setState(prev => ({ ...prev, customEndDate: e.target.value }))}
              className="px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            {state.customStartDate && state.customEndDate && (
              <button
                onClick={() => loadReports()}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                Apply
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Member Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <p className="text-sm text-gray-500">Total Members</p>
          <p className="text-3xl font-bold text-primary-900 mt-1">{state.memberStats.total.toLocaleString()}</p>
          <p className="text-sm text-green-600 mt-2">+{state.memberStats.newThisPeriod} new this period</p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <p className="text-sm text-gray-500">Active Members</p>
          <p className="text-3xl font-bold text-green-600 mt-1">{state.memberStats.active.toLocaleString()}</p>
          <p className="text-sm text-gray-500 mt-2">{Math.round((state.memberStats.active / (state.memberStats.total || 1)) * 100)}% active rate</p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-3xl font-bold text-secondary-600 mt-1">{formatCurrency(state.paymentStats.totalRevenue)}</p>
          <p className="text-sm text-gray-500 mt-2">{state.paymentStats.totalTransactions} transactions</p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <p className="text-sm text-gray-500">Active Livery</p>
          <p className="text-3xl font-bold text-teal-600 mt-1">{state.liveryStats.active}</p>
          <p className="text-sm text-gray-500 mt-1">{formatCurrency(state.liveryStats.totalRevenue)}/month</p>
        </div>
      </div>

      {/* Charts & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Members by Role */}
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <h3 className="text-lg font-bold text-primary-900 mb-4">Members by Role</h3>
          <div className="space-y-3">
            {Object.entries(state.memberStats.byRole).map(([role, count]) => (
              <div key={role} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                    <span className="text-xs font-bold text-primary-600">{role.charAt(0)}</span>
                  </div>
                  <span className="font-medium text-gray-700">{role}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-600 rounded-full"
                      style={{ width: `${(count / (state.memberStats.total || 1)) * 100}%` }}
                    />
                  </div>
                  <span className="font-bold text-primary-900 w-16 text-right">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Revenue by Type */}
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <h3 className="text-lg font-bold text-primary-900 mb-4">Revenue by Payment Type</h3>
          <div className="space-y-3">
            {Object.entries(state.paymentStats.byType).map(([type, stats]) => (
              <div key={type} className="flex items-center justify-between">
                <span className="font-medium text-gray-700 capitalize">{type.replace('_', ' ')}</span>
                <div className="flex items-center gap-4 text-right">
                  <span className="text-sm text-gray-500">{stats.count} txns</span>
                  <span className="font-bold text-primary-900">{formatCurrency(stats.amount)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Status */}
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <h3 className="text-lg font-bold text-primary-900 mb-4">Payment Status Breakdown</h3>
          <div className="grid grid-cols-2 gap-4">
            {Object.entries(state.paymentStats.byStatus).map(([status, stats]) => (
              <div key={status} className="p-4 rounded-lg bg-gray-50">
                <p className="text-sm font-medium capitalize text-gray-700">{status}</p>
                <p className="text-2xl font-bold text-primary-900 mt-1">{stats.count}</p>
                <p className="text-sm text-gray-500">{formatCurrency(stats.amount)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Event Stats */}
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <h3 className="text-lg font-bold text-primary-900 mb-4">Events Overview</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-purple-50">
              <p className="text-sm text-purple-700">Total Events</p>
              <p className="text-2xl font-bold text-purple-900">{state.eventStats.total}</p>
            </div>
            <div className="p-4 rounded-lg bg-blue-50">
              <p className="text-sm text-blue-700">Upcoming</p>
              <p className="text-2xl font-bold text-blue-900">{state.eventStats.upcoming}</p>
            </div>
            <div className="p-4 rounded-lg bg-green-50">
              <p className="text-sm text-green-700">Completed</p>
              <p className="text-2xl font-bold text-green-900">{state.eventStats.completed}</p>
            </div>
            <div className="p-4 rounded-lg bg-amber-50">
              <p className="text-sm text-amber-700">Total Registrations</p>
              <p className="text-2xl font-bold text-amber-900">{state.eventStats.totalRegistrations}</p>
            </div>
          </div>
        </div>

        {/* Livery Stats */}
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <h3 className="text-lg font-bold text-primary-900 mb-4">Livery by Type</h3>
          <div className="space-y-3">
            {Object.entries(state.liveryStats.byType).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-700 capitalize">{type.replace('_', ' ')}</span>
                <span className="font-bold text-primary-900">{count} stables</span>
              </div>
            ))}
            {Object.keys(state.liveryStats.byType).length === 0 && (
              <p className="text-gray-500 text-center py-4">No active livery agreements</p>
            )}
          </div>
        </div>

        {/* Daily Revenue Trend */}
        <div className="bg-white rounded-xl p-6 border border-gray-100 lg:col-span-2">
          <h3 className="text-lg font-bold text-primary-900 mb-4">Daily Revenue Trend</h3>
          <div className="h-64 flex items-end gap-2 px-2">
            {state.paymentStats.dailyRevenue.length > 0 ? (
              state.paymentStats.dailyRevenue.map((day, i) => (
                <div key={day.date} className="flex-1 flex flex-col items-center">
                  <div
                    className="w-full bg-primary-600 rounded-t transition-all hover:bg-primary-700 cursor-pointer"
                    style={{
                      height: `${Math.max(20, (day.amount / Math.max(...state.paymentStats.dailyRevenue.map(d => d.amount))) * 100)}%`,
                      minHeight: '20px',
                    }}
                    title={`${formatDate(day.date)}: ${formatCurrency(day.amount)}`}
                  />
                  <span className="text-xs text-gray-500 mt-2 transform -rotate-45 w-16 text-center">{formatDate(day.date).slice(0, 6)}</span>
                </div>
              ))
            ) : (
              <p className="text-gray-500 w-full text-center">No revenue data for this period</p>
            )}
          </div>
        </div>
      </div>

      {/* Data Exports */}
      <div className="bg-white rounded-xl p-6 border border-gray-100">
        <h3 className="text-lg font-bold text-primary-900 mb-4">Export Data</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => downloadCSV(state.exportData.members, `members-export-${new Date().toISOString().split('T')[0]}.csv`)}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
          >
            <p className="font-medium text-primary-900">Export Members</p>
            <p className="text-sm text-gray-500 mt-1">{state.exportData.members.length} records</p>
          </button>
          <button
            onClick={() => downloadCSV(state.exportData.payments, `payments-export-${new Date().toISOString().split('T')[0]}.csv`)}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
          >
            <p className="font-medium text-primary-900">Export Payments</p>
            <p className="text-sm text-gray-500 mt-1">{state.exportData.payments.length} records</p>
          </button>
          <button
            onClick={() => downloadCSV(state.exportData.events, `events-export-${new Date().toISOString().split('T')[0]}.csv`)}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
          >
            <p className="font-medium text-primary-900">Export Events</p>
            <p className="text-sm text-gray-500 mt-1">{state.exportData.events.length} records</p>
          </button>
        </div>
      </div>
    </div>
  );
}