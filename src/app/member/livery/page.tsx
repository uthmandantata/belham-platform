'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser as supabase, getCurrentUser, createLiveryAgreement } from '@/lib/supabase-browser';
import { Member, LiveryAgreement, Horse } from '@/lib/supabase/types';

interface LiveryPageData {
  member: Member | null;
  agreements: LiveryAgreement[];
  horses: Horse[];
  loading: boolean;
  showAddModal: boolean;
  activeTab: 'active' | 'past';
}

export default function MemberLiveryPage() {
  const [data, setData] = useState<LiveryPageData>({
    member: null,
    agreements: [],
    horses: [],
    loading: true,
    showAddModal: false,
    activeTab: 'active',
  });

  const [formData, setFormData] = useState({
    horse_id: '',
    livery_type: 'full' as 'full' | 'partial' | 'diy',
    start_date: '',
    end_date: '',
    monthly_fee: '',
    stall_number: '',
    notes: '',
  });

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

      // Get member's horses
      const { data: horses, error: horsesError } = await supabase
        .from('horses')
        .select('*')
        .eq('owner_member_id', member.id)
        .order('name');

      // Get livery agreements
      const { data: agreements, error } = await supabase
        .from('livery_agreements')
        .select('*, horses(*)')
        .eq('member_id', member.id)
        .order('created_at', { ascending: false });

      if (horsesError) console.error('Error fetching horses:', horsesError);
      if (error) console.error('Error fetching livery agreements:', error);

      setData({
        member,
        agreements: (agreements || []) as LiveryAgreement[],
        horses: horses || [],
        loading: false,
        showAddModal: false,
        activeTab: 'active',
      });
    } catch (error) {
      console.error('Error loading livery:', error);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  const handleCreateAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data.member) return;

    const { error } = await createLiveryAgreement(
      data.member.id,
      formData.horse_id,
      formData.livery_type as 'full' | 'partial' | 'diy',
      formData.start_date,
      formData.end_date || '',
      parseInt(formData.monthly_fee),
      formData.stall_number,
      formData.notes || ''
    );

    if (error) {
      alert(error);
      return;
    }

    setData(prev => ({ ...prev, showAddModal: false }));
    setFormData({
      horse_id: '',
      livery_type: 'full',
      start_date: '',
      end_date: '',
      monthly_fee: '',
      stall_number: '',
      notes: '',
    });
    loadData();
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount: number | undefined | null) => {
    if (!amount) return '₦0';
    return `₦${(amount / 100).toLocaleString()}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-700';
      case 'expired': return 'bg-gray-100 text-gray-700';
      case 'terminated': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getLiveryTypeLabel = (type: string) => {
    switch (type) {
      case 'full': return 'Full Livery';
      case 'partial': return 'Partial Livery';
      case 'diy': return 'DIY Livery';
      default: return type;
    }
  };

  if (data.loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!data.member) return null;

  const activeAgreements = data.agreements.filter((a: LiveryAgreement) => a.status === 'active');
  const pastAgreements = data.agreements.filter((a: LiveryAgreement) => a.status !== 'active');
  const currentAgreements = data.activeTab === 'active' ? activeAgreements : pastAgreements;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-primary-900">Livery Management</h1>
          <p className="mt-2 text-gray-600">Manage your horse livery agreements</p>
        </div>
        <button
          onClick={() => {
            if (data.horses.length === 0) {
              alert('You need to add a horse first. Go to the Horses page.');
              return;
            }
            setData(prev => ({ ...prev, showAddModal: true }));
          }}
          className="bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
          disabled={data.horses.length === 0}
        >
          New Agreement
        </button>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-8" aria-label="Livery tabs">
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'active' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'active'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Active ({activeAgreements.length})
          </button>
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'past' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'past'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Past ({pastAgreements.length})
          </button>
        </nav>
      </div>

      {/* Agreements List */}
      {currentAgreements.length > 0 ? (
        <div className="space-y-4">
          {currentAgreements.map((agreement, index) => {
            const horse = agreement.horses as Horse | null;
            return (
              <div
                key={agreement.id}
                className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-3">
                    <h3 className="text-xl font-bold text-primary-900">
                      {horse?.name || 'Unknown Horse'}
                    </h3>
                    <span className="px-2 py-1 text-xs font-medium bg-secondary-100 text-secondary-700 rounded-full">
                      {getLiveryTypeLabel(agreement.service_type)}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(agreement.status)}`}>
                      {agreement.status.charAt(0).toUpperCase() + agreement.status.slice(1)}
                    </span>
                  </div>

                  {horse && (
                    <p className="text-sm text-gray-500 mb-2">
                      {horse.breed} • {horse.age} years • {horse.color}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-6 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>
                        {formatDate(agreement.start_date)}
                        {agreement.end_date && ` – ${formatDate(agreement.end_date)}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>Stall: {agreement.stall_number || 'TBA'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{formatCurrency(agreement.monthly_fee)}/month</span>
                    </div>
                  </div>

                  {agreement.notes && (
                    <p className="mt-3 text-sm text-gray-500 italic">{agreement.notes}</p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {agreement.status === 'active' && (
                    <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                      View Invoice
                    </button>
                  )}
                  <button className="text-gray-600 hover:text-gray-700 text-sm font-medium">
                    Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl p-12 text-center">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            {data.activeTab === 'active' ? 'No active livery agreements' : 'No past livery agreements'}
          </h3>
          <p className="text-gray-500 mb-6">
            {data.activeTab === 'active'
              ? 'Create a new livery agreement for your horse'
              : 'Your past agreements will appear here'}
          </p>
          {data.activeTab === 'active' && data.horses.length > 0 && (
            <button
              onClick={() => setData(prev => ({ ...prev, showAddModal: true }))}
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
            >
              Create Agreement
            </button>
          )}
          {data.activeTab === 'active' && data.horses.length === 0 && (
            <a
              href="/member/horses"
              className="inline-block bg-primary-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
            >
              Add a Horse First
            </a>
          )}
        </div>
      )}

      {/* Create Agreement Modal */}
      {data.showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary-900">New Livery Agreement</h2>
              <button
                onClick={() => setData(prev => ({ ...prev, showAddModal: false }))}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateAgreement} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Horse *</label>
                <select
                  value={formData.horse_id}
                  onChange={e => setFormData(prev => ({ ...prev, horse_id: e.target.value }))}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">Select a horse</option>
                  {data.horses.map(horse => (
                    <option key={horse.id} value={horse.id}>
                      {horse.name} ({horse.breed})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Livery Type *</label>
                <select
                  value={formData.livery_type}
                  onChange={e => setFormData(prev => ({ ...prev, livery_type: e.target.value as 'full' | 'partial' | 'diy' }))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="full">Full Livery - Complete care (feeding, grooming, exercise, stall cleaning)</option>
                  <option value="partial">Partial Livery - Basic care (feeding, stall cleaning)</option>
                  <option value="diy">DIY Livery - Stall only, owner handles all care</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Start Date *</label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={e => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End Date (optional)</label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={e => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Fee (₦) *</label>
                  <input
                    type="number"
                    value={formData.monthly_fee}
                    onChange={e => setFormData(prev => ({ ...prev, monthly_fee: e.target.value }))}
                    required
                    min="0"
                    step="10000"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="15000000"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Stall Number *</label>
                  <input
                    type="text"
                    value={formData.stall_number}
                    onChange={e => setFormData(prev => ({ ...prev, stall_number: e.target.value }))}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="A-12"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  placeholder="Special requirements, feeding instructions, etc."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setData(prev => ({ ...prev, showAddModal: false }))}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
                >
                  Create Agreement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}