'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, Match, MatchType } from '@/lib/supabase/types';

interface EventsPageState {
  events: Match[];
  loading: boolean;
  showAddModal: boolean;
  activeTab: 'upcoming' | 'past';
  searchQuery: string;
  filterType: string;
}

export default function AdminEventsPage() {
  const [state, setState] = useState<EventsPageState>({
    events: [],
    loading: true,
    showAddModal: false,
    activeTab: 'upcoming',
    searchQuery: '',
    filterType: '',
  });

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    match_type: 'Tournament' as MatchType,
    date: '',
    start_time: '',
    end_time: '',
    field_id: '',
    entry_fee_cents: 0,
    is_public: true,
  });

  useEffect(() => {
    loadData();
  }, [state.activeTab, state.searchQuery, state.filterType]);

  const loadData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));

      const member = await getCurrentUser();
      if (!member || (member.role !== 'Admin' && member.role !== 'Super-admin')) {
        window.location.href = '/member/dashboard';
        return;
      }

      let query = supabase
        .from('matches')
        .select('*')
        .order('date', { ascending: state.activeTab === 'upcoming' });

      if (state.activeTab === 'upcoming') {
        query = query.eq('status', 'upcoming');
      } else {
        query = query.in('status', ['completed', 'postponed']);
      }

      if (state.searchQuery) {
        query = query.ilike('title', `%${state.searchQuery}%`);
      }

      if (state.filterType) {
        query = query.eq('match_type', state.filterType);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching events:', error);
        return;
      }

      setState(prev => ({ ...prev, events: (data || []) as Match[], loading: false }));
    } catch (error) {
      console.error('Error loading events:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();

    const { error } = await supabase
      .from('matches')
      .insert({
        title: formData.title,
        description: formData.description,
        match_type: formData.match_type,
        date: formData.date,
        start_time: formData.start_time,
        end_time: formData.end_time,
        field_id: formData.field_id || null,
        participating_teams: [],
        entry_fee_cents: formData.entry_fee_cents,
        is_public: formData.is_public,
        status: 'upcoming' as const,
      } as Match);

    if (error) {
      alert('Failed to create event: ' + error.message);
      return;
    }

    setState(prev => ({ ...prev, showAddModal: false }));
    setFormData({
      title: '',
      description: '',
      match_type: 'Tournament',
      date: '',
      start_time: '',
      end_time: '',
      field_id: '',
      entry_fee_cents: 0,
      is_public: true,
    });
    loadData();
  };

  const handleStatusChange = async (eventId: string, newStatus: Match['status']) => {
    const { error } = await supabase
      .from('matches')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', eventId);

    if (error) {
      alert('Failed to update status: ' + error.message);
      return;
    }
    loadData();
  };

  const handleDelete = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) return;

    const { error } = await supabase
      .from('matches')
      .delete()
      .eq('id', eventId);

    if (error) {
      alert('Failed to delete event: ' + error.message);
      return;
    }
    loadData();
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (timeStr: string) => {
    return new Date(`2000-01-01T${timeStr}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatCurrency = (amount: number) => {
    return `₦${(amount / 100).toLocaleString()}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'upcoming':
        return 'bg-blue-100 text-blue-700';
      case 'live':
        return 'bg-green-100 text-green-700';
      case 'completed':
        return 'bg-gray-100 text-gray-700';
      case 'postponed':
        return 'bg-amber-100 text-amber-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const matchTypes: MatchType[] = ['Tournament', 'Match', 'Clinic', 'Chukka', 'Friendly'];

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
          <h1 className="text-3xl font-bold text-primary-900">Events & Tournaments</h1>
          <p className="mt-2 text-gray-600">Manage all polo events, tournaments, and clinics</p>
        </div>
        <button
          onClick={() => setState(prev => ({ ...prev, showAddModal: true }))}
          className="bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
        >
          Create New Event
        </button>
      </div>

      {/* Tabs & Filters */}
      <div className="bg-white rounded-xl p-6 border border-gray-100 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex gap-4">
            <button
              onClick={() => setState(prev => ({ ...prev, activeTab: 'upcoming', searchQuery: '', filterType: '' }))}
              className={`py-2 px-4 border-b-2 font-medium text-sm transition-colors ${
                state.activeTab === 'upcoming'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Upcoming
            </button>
            <button
              onClick={() => setState(prev => ({ ...prev, activeTab: 'past', searchQuery: '', filterType: '' }))}
              className={`py-2 px-4 border-b-2 font-medium text-sm transition-colors ${
                state.activeTab === 'past'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Past Events
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              type="text"
              placeholder="Search by event name..."
              value={state.searchQuery}
              onChange={e => setState(prev => ({ ...prev, searchQuery: e.target.value }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Type</label>
            <select
              value={state.filterType}
              onChange={e => setState(prev => ({ ...prev, filterType: e.target.value }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Types</option>
              {matchTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {state.events.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Event</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date & Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Entry Fee</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Public</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {state.events.map((event) => (
                  <tr key={event.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{event.title}</p>
                        {event.description && (
                          <p className="text-sm text-gray-500 truncate max-w-xs">{event.description}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-xs font-medium bg-secondary-100 text-secondary-700 rounded-full">
                        {event.match_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-700">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{formatDate(event.date)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{formatTime(event.start_time)} – {formatTime(event.end_time)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={event.status}
                        onChange={e => handleStatusChange(event.id, e.target.value as Match['status'])}
                        className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(event.status)} border-0 focus:ring-2 focus:ring-primary-500 bg-opacity-50`}
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="live">Live</option>
                        <option value="completed">Completed</option>
                        <option value="postponed">Postponed</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-gray-900 font-medium">
                      {event.entry_fee_cents > 0 ? formatCurrency(event.entry_fee_cents) : 'Free'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        event.is_public ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {event.is_public ? 'Public' : 'Private'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleStatusChange(event.id, event.status === 'upcoming' ? 'completed' : 'upcoming')}
                          className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                        >
                          {event.status === 'upcoming' ? 'Complete' : 'Reopen'}
                        </button>
                        <button
                          onClick={() => handleStatusChange(event.id, 'postponed')}
                          className="text-amber-600 hover:text-amber-700 text-sm font-medium"
                        >
                          Postpone
                        </button>
                        <button
                          onClick={() => handleDelete(event.id)}
                          className="text-red-600 hover:text-red-700 text-sm font-medium"
                        >
                          Delete
                        </button>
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
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              {state.activeTab === 'upcoming' ? 'No upcoming events' : 'No past events'}
            </h3>
            <p className="text-gray-500 mb-6">
              {state.activeTab === 'upcoming'
                ? 'Create your first tournament or event'
                : 'Completed events will appear here'}
            </p>
            <button
              onClick={() => setState(prev => ({ ...prev, showAddModal: true }))}
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
            >
              Create Event
            </button>
          </div>
        )}
      </div>

      {/* Create Event Modal */}
      {state.showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary-900">Create New Event</h2>
              <button
                onClick={() => setState(prev => ({ ...prev, showAddModal: false }))}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Event Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Belham Polo Championship 2026"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  placeholder="Event details, rules, schedule, etc."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Event Type *</label>
                  <select
                    value={formData.match_type}
                    onChange={e => setFormData(prev => ({ ...prev, match_type: e.target.value as MatchType }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    {matchTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Polo Field</label>
                  <input
                    type="text"
                    value={formData.field_id}
                    onChange={e => setFormData(prev => ({ ...prev, field_id: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Field A / Field B"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Start Time *</label>
                  <input
                    type="time"
                    value={formData.start_time}
                    onChange={e => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End Time *</label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={e => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Entry Fee (₦)</label>
                  <input
                    type="number"
                    value={formData.entry_fee_cents / 100}
                    onChange={e => setFormData(prev => ({ ...prev, entry_fee_cents: parseFloat(e.target.value) * 100 }))}
                    min="0"
                    step="1000"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="0"
                  />
                  <p className="mt-1 text-xs text-gray-500">Amount in Naira (will be converted to kobo)</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_public}
                    onChange={e => setFormData(prev => ({ ...prev, is_public: e.target.checked }))}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">Public event (visible to all members)</span>
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setState(prev => ({ ...prev, showAddModal: false }))}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
                >
                  Create Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}