'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, Session, Horse, SessionStatus } from '@/lib/supabase/types';

interface CoachSessionsState {
  loading: boolean;
  coach: Member | null;
  sessions: (Session & { member_name?: string; horse_name?: string })[];
  students: Member[];
  horses: Horse[];
  showModal: boolean;
  editingSession: (Session & { member_name?: string; horse_name?: string }) | null;
  formData: {
    title: string;
    member_id: string | null;
    horse_id: string | null;
    date: string;
    start_time: string;
    end_time: string;
    notes: string;
    status: SessionStatus;
  };
  activeTab: 'upcoming' | 'past';
  searchQuery: string;
  currentPage: number;
  totalPages: number;
}

const ITEMS_PER_PAGE = 10;

export default function CoachSessionsPage() {
  const [state, setState] = useState<CoachSessionsState>({
    loading: true,
    coach: null,
    sessions: [],
    students: [],
    horses: [],
    showModal: false,
    editingSession: null,
    formData: {
      title: '',
      member_id: '',
      horse_id: '',
      date: '',
      start_time: '',
      end_time: '',
      notes: '',
      status: 'scheduled',
    },
    activeTab: 'upcoming',
    searchQuery: '',
    currentPage: 1,
    totalPages: 1,
  });

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));

      const member = await getCurrentUser();
      if (!member || member.role !== 'Coach') {
        window.location.href = '/member/dashboard';
        return;
      }

      const [studentsResult, horsesResult] = await Promise.all([
        supabase.from('members').select('id, full_name').eq('coach_id', member.id).eq('role', 'Member'),
        supabase.from('horses').select('id, name').eq('coach_id', member.id).eq('status', 'active'),
      ]);

      setState(prev => ({
        ...prev,
        coach: member,
        students: studentsResult.data || [],
        horses: horsesResult.data || [],
      }));

      loadSessions();
    } catch (error) {
      console.error('Error loading initial data:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const loadSessions = async () => {
    const { coach, activeTab, searchQuery, currentPage } = state;
    if (!coach) return;

    try {
      setState(prev => ({ ...prev, loading: true }));

      const today = new Date().toISOString().split('T')[0];

      let query = supabase
        .from('sessions')
        .select(`
          *,
          members!sessions_member_id_fkey(full_name),
          horses!sessions_horse_id_fkey(name)
        `, { count: 'exact' })
        .eq('coach_id', coach.id)
        .order('date', { ascending: activeTab === 'upcoming' })
        .order('start_time', { ascending: true });

      if (activeTab === 'upcoming') {
        query = query.gte('date', today);
      } else {
        query = query.lt('date', today);
      }

      if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,notes.ilike.%${searchQuery}%,members.full_name.ilike.%${searchQuery}%`);
      }

      const from = (currentPage - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        console.error('Error fetching sessions:', error);
        return;
      }

      const sessionsWithRelations = (data || []).map(s => ({
        ...s,
        member_name: (s as any).members?.full_name,
        horse_name: (s as any).horses?.name,
      }));

      setState(prev => ({
        ...prev,
        sessions: sessionsWithRelations,
        totalPages: Math.ceil((count || 0) / ITEMS_PER_PAGE),
        loading: false,
      }));
    } catch (error) {
      console.error('Error loading sessions:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const handleTabChange = (tab: 'upcoming' | 'past') => {
    setState(prev => ({ ...prev, activeTab: tab, currentPage: 1 }));
  };

  const openCreateModal = () => {
    setState(prev => ({
      ...prev,
      showModal: true,
      editingSession: null,
      formData: {
        title: '',
        member_id: null,
        horse_id: null,
        date: new Date().toISOString().split('T')[0],
        start_time: '09:00',
        end_time: '10:00',
        notes: '',
        status: 'scheduled' as SessionStatus,
      },
    }));
  };

  const openEditModal = (session: Session & { member_name?: string; horse_name?: string }) => {
    setState(prev => ({
      ...prev,
      showModal: true,
      editingSession: session,
      formData: {
        title: session.title || '',
        member_id: session.member_id,
        horse_id: session.horse_id || '',
        date: session.date,
        start_time: session.start_time,
        end_time: session.end_time,
        notes: session.notes || '',
        status: session.status,
      },
    }));
  };

  const closeModal = () => {
    setState(prev => ({ ...prev, showModal: false, editingSession: null }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { coach, editingSession, formData } = state;
    if (!coach) return;

    try {
      const sessionData = {
        ...formData,
        coach_id: coach.id,
        updated_at: new Date().toISOString(),
      };

      if (editingSession) {
        const { error } = await supabase
          .from('sessions')
          .update(sessionData)
          .eq('id', editingSession.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('sessions')
          .insert([{ ...sessionData, created_at: new Date().toISOString() }]);

        if (error) throw error;
      }

      closeModal();
      loadSessions();
    } catch (error) {
      console.error('Error saving session:', error);
      alert('Failed to save session: ' + (error as Error).message);
    }
  };

  const handleDelete = async (sessionId: string) => {
    if (!confirm('Are you sure you want to delete this session?')) return;

    try {
      const { error } = await supabase.from('sessions').delete().eq('id', sessionId);
      if (error) throw error;
      loadSessions();
    } catch (error) {
      console.error('Error deleting session:', error);
      alert('Failed to delete session: ' + (error as Error).message);
    }
  };

  const handleStatusChange = async (sessionId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('sessions')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', sessionId);

      if (error) throw error;
      loadSessions();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status: ' + (error as Error).message);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (timeStr: string) => {
    return new Date(`2000-01-01T${timeStr}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-700';
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      case 'no_show':
        return 'bg-gray-100 text-gray-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusActions = (status: string) => {
    switch (status) {
      case 'scheduled':
        return ['completed', 'cancelled'];
      case 'completed':
        return ['scheduled'];
      case 'cancelled':
        return ['scheduled'];
      case 'no_show':
        return ['scheduled'];
      default:
        return [];
    }
  };

  if (state.loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900">Sessions</h1>
          <p className="mt-2 text-gray-600">Manage your training sessions</p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2 bg-secondary-600 text-white rounded-lg hover:bg-secondary-700 transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          New Session
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-100 mb-6">
        <div className="flex border-b border-gray-100">
          {(['upcoming', 'past'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => handleTabChange(tab)}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                state.activeTab === tab
                  ? 'border-secondary-500 text-secondary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search sessions by title, notes, or student name..."
          value={state.searchQuery}
          onChange={e => setState(prev => ({ ...prev, searchQuery: e.target.value, currentPage: 1 }))}
          className="w-full max-w-md px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
        />
      </div>

      {/* Sessions Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {state.sessions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Session</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Horse</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {state.sessions.map((session) => (
                  <tr key={session.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{session.title || 'Training Session'}</p>
                      {session.notes && (
                        <p className="text-sm text-gray-500 truncate max-w-xs">{session.notes}</p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{session.member_name || 'Unknown'}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-700">{session.horse_name || '—'}</p>
                    </td>
                    <td className="px-6 py-4 text-gray-700">{formatDate(session.date)}</td>
                    <td className="px-6 py-4 text-gray-700">
                      {formatTime(session.start_time)} – {formatTime(session.end_time)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(session.status)}`}>
                        {session.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(session)}
                          className="text-sm text-secondary-600 hover:text-secondary-700 font-medium"
                        >
                          Edit
                        </button>
                        {getStatusActions(session.status).map(newStatus => (
                          <button
                            key={newStatus}
                            onClick={() => handleStatusChange(session.id, newStatus)}
                            className="text-sm text-green-600 hover:text-green-700 font-medium"
                          >
                            {newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}
                          </button>
                        ))}
                        <button
                          onClick={() => handleDelete(session.id)}
                          className="text-sm text-red-600 hover:text-red-700 font-medium"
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
              {state.activeTab === 'upcoming' ? 'No upcoming sessions' : 'No past sessions'}
            </h3>
            <p className="text-gray-500 mb-4">
              {state.activeTab === 'upcoming'
                ? 'Schedule your first training session'
                : 'Completed sessions will appear here'}
            </p>
            <button onClick={openCreateModal} className="px-4 py-2 bg-secondary-600 text-white rounded-lg hover:bg-secondary-700">
              Schedule Session
            </button>
          </div>
        )}

        {/* Pagination */}
        {state.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {(state.currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(state.currentPage * ITEMS_PER_PAGE, state.sessions.length)} sessions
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

      {/* Create/Edit Modal */}
      {state.showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50" onClick={closeModal} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-xl font-bold text-secondary-900">
                  {state.editingSession ? 'Edit Session' : 'Schedule New Session'}
                </h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Session Title</label>
                  <input
                    type="text"
                    value={state.formData.title}
                    onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, title: e.target.value } }))}
                    placeholder="e.g., Jumping Lesson, Flatwork, Dressage"
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Student *</label>
                    <select
                      value={state.formData.member_id || ''}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, member_id: e.target.value || null } }))}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select student</option>
                      {state.students.map(s => (
                        <option key={s.id} value={s.id}>{s.full_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Horse</label>
                    <select
                      value={state.formData.horse_id || ''}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, horse_id: e.target.value || null } }))}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    >
                      <option value="">No horse assigned</option>
                      {state.horses.map(h => (
                        <option key={h.id} value={h.id}>{h.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                    <input
                      type="date"
                      value={state.formData.date}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, date: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Time *</label>
                    <input
                      type="time"
                      value={state.formData.start_time}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, start_time: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Time *</label>
                    <input
                      type="time"
                      value={state.formData.end_time}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, end_time: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea
                    value={state.formData.notes}
                    onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, notes: e.target.value } }))}
                    rows={3}
                    placeholder="Session objectives, focus areas, equipment needed..."
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                  />
                </div>

                {state.editingSession && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <select
                      value={state.formData.status}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, status: e.target.value as SessionStatus } }))}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="no_show">No Show</option>
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-4 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-secondary-600 text-white rounded-lg hover:bg-secondary-700"
                  >
                    {state.editingSession ? 'Update Session' : 'Create Session'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}