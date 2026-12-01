'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, TrainingSession, Payment } from '@/lib/supabase/types';

interface EnrichedBooking {
  id: string;
  title: string;
  booking_date: string;
  booking_status: string;
  horse_name?: string;
}

interface CoachMembersState {
  loading: boolean;
  coach: Member | null;
  students: (Member & {
    sessionCount?: number;
    lastSessionDate?: string;
    totalPaid?: number;
    upcomingSessions?: number;
  })[];
  selectedStudent: (Member & {
    sessionCount?: number;
    lastSessionDate?: string;
    totalPaid?: number;
    upcomingSessions?: number;
    recentSessions?: EnrichedBooking[];
    recentPayments?: Payment[];
  }) | null;
  showDetailModal: boolean;
  searchQuery: string;
  statusFilter: string;
  membershipFilter: string;
  currentPage: number;
  totalPages: number;
}

const ITEMS_PER_PAGE = 15;

export default function CoachMembersPage() {
  const [state, setState] = useState<CoachMembersState>({
    loading: true,
    coach: null,
    students: [],
    selectedStudent: null,
    showDetailModal: false,
    searchQuery: '',
    statusFilter: '',
    membershipFilter: '',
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

      setState(prev => ({ ...prev, coach: member }));
      loadStudents();
    } catch (error) {
      console.error('Error loading initial data:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const loadStudents = async () => {
    const { coach, searchQuery, statusFilter, membershipFilter, currentPage } = state;
    if (!coach) return;

    try {
      setState(prev => ({ ...prev, loading: true }));

      let query = supabase
        .from('members')
        .select(`
          *,
          sessions:member_id(count),
          payments:member_id(count)
        `, { count: 'exact' })
        .eq('coach_id', coach.id)
        .eq('role', 'Member')
        .order('full_name', { ascending: true });

      if (searchQuery) {
        query = query.or(`full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%,phone.ilike.%${searchQuery}%`);
      }
      if (statusFilter) {
        query = query.eq('status', statusFilter);
      }
      if (membershipFilter) {
        query = query.eq('membership_type', membershipFilter);
      }

      const from = (currentPage - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        console.error('Error fetching students:', error);
        return;
      }

      // Enrich student data with additional info
      const enrichedStudents = await Promise.all((data || []).map(async (student) => {
        const today = new Date().toISOString().split('T')[0];

        // Get recent sessions
        const { data: sessions } = await supabase
          .from('sessions')
          .select(`
            *,
            horses!sessions_horse_id_fkey(name)
          `)
          .eq('member_id', student.id)
          .order('date', { ascending: false })
          .limit(5);

        // Get last session date
        const lastSession = sessions?.[0];

        // Count upcoming sessions
        const { count: upcomingCount } = await supabase
          .from('sessions')
          .select('*', { count: 'exact', head: true })
          .eq('member_id', student.id)
          .eq('status', 'scheduled')
          .gte('date', today);

        // Get total paid
        const { data: payments } = await supabase
          .from('payments')
          .select('amount_cents')
          .eq('member_id', student.id)
          .eq('status', 'completed');

        const totalPaid = payments?.reduce((sum, p) => sum + p.amount_cents, 0) || 0;

        return {
          ...student,
          sessionCount: (student as any).sessions?.[0]?.count || 0,
          lastSessionDate: lastSession?.date,
          totalPaid,
          upcomingSessions: upcomingCount || 0,
        };
      }));

      setState(prev => ({
        ...prev,
        students: enrichedStudents,
        totalPages: Math.ceil((count || 0) / ITEMS_PER_PAGE),
        loading: false,
      }));
    } catch (error) {
      console.error('Error loading students:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const openStudentDetail = async (student: Member) => {
    try {
      // Fetch detailed data for the student
      const today = new Date().toISOString().split('T')[0];

      const [
        { data: recentBookings },
        { data: recentPayments },
        { count: upcomingCount },
      ] = await Promise.all([
        supabase
          .from('bookings')
          .select(`
            *,
            training_sessions!bookings_session_id_fkey(
              *,
              horses!training_sessions_horse_id_fkey(name)
            )
          `)
          .eq('member_id', student.id)
          .order('booking_date', { ascending: false })
          .limit(10),
        supabase
          .from('payments')
          .select('*')
          .eq('member_id', student.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('bookings')
          .select('*', { count: 'exact', head: true })
          .eq('member_id', student.id)
          .eq('status', 'confirmed')
          .gte('booking_date', today),
      ]);

      const { data: allBookings } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('member_id', student.id);

      const { data: completedPayments } = await supabase
        .from('payments')
        .select('amount_cents')
        .eq('member_id', student.id)
        .eq('status', 'completed');

      const totalPaid = completedPayments?.reduce((sum, p) => sum + p.amount_cents, 0) || 0;

      const enrichedStudent = {
        ...student,
        sessionCount: allBookings?.length || 0,
        lastSessionDate: recentBookings?.[0]?.booking_date,
        totalPaid,
        upcomingSessions: upcomingCount || 0,
        recentSessions: (recentBookings || []).map(b => ({
          ...b.training_sessions,
          booking_date: b.booking_date,
          booking_status: b.status,
          horse_name: (b.training_sessions as any)?.horses?.name,
        })),
        recentPayments: recentPayments || [],
      };

      setState(prev => ({
        ...prev,
        selectedStudent: enrichedStudent,
        showDetailModal: true,
      }));
    } catch (error) {
      console.error('Error loading student detail:', error);
      alert('Failed to load student details');
    }
  };

  const closeDetailModal = () => {
    setState(prev => ({ ...prev, showDetailModal: false, selectedStudent: null }));
  };

  const formatCurrency = (amount: number) => {
    return `₦${(amount / 100).toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700';
      case 'inactive':
        return 'bg-gray-100 text-gray-700';
      default:
        return 'bg-gray-100 text-gray-700';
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
          <h1 className="text-3xl font-bold text-secondary-900">My Students</h1>
          <p className="mt-2 text-gray-600">Manage students assigned to you</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-6 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={state.searchQuery}
            onChange={e => setState(prev => ({ ...prev, searchQuery: e.target.value, currentPage: 1 }))}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
          />
        </div>
        <div className="w-full sm:w-48">
          <select
            value={state.statusFilter}
            onChange={e => setState(prev => ({ ...prev, statusFilter: e.target.value, currentPage: 1 }))}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
            <option value="expired">Expired</option>
          </select>
        </div>
        <div className="w-full sm:w-48">
          <select
            value={state.membershipFilter}
            onChange={e => setState(prev => ({ ...prev, membershipFilter: e.target.value, currentPage: 1 }))}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
          >
            <option value="">All Memberships</option>
            <option value="Playing">Playing</option>
            <option value="Associate">Associate</option>
            <option value="Student">Student</option>
          </select>
        </div>
        {(state.searchQuery || state.statusFilter || state.membershipFilter) && (
          <button
            onClick={() => setState(prev => ({ ...prev, searchQuery: '', statusFilter: '', membershipFilter: '', currentPage: 1 }))}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {state.students.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Membership</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Sessions</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Upcoming</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Paid</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {state.students.map((student) => (
                  <tr key={student.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => openStudentDetail(student)}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-secondary-100 flex items-center justify-center">
                          <span className="text-sm font-bold text-secondary-600">
                            {student.full_name?.charAt(0).toUpperCase() || 'U'}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{student.full_name}</p>
                          <p className="text-xs text-gray-500">Member since {formatDate(student.created_at)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-700">{student.email}</p>
                      <p className="text-sm text-gray-500">{student.phone || '—'}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-xs font-medium bg-secondary-100 text-secondary-700 rounded-full">
                        {student.plan_id || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(student.is_active ? 'active' : 'inactive')}`}>
                        {student.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center text-gray-700">{student.sessionCount || 0}</td>
                    <td className="px-6 py-4 text-center text-gray-700">{student.upcomingSessions || 0}</td>
                    <td className="px-6 py-4 text-right font-medium text-secondary-600">{formatCurrency(student.totalPaid || 0)}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openStudentDetail(student);
                        }}
                        className="text-sm text-secondary-600 hover:text-secondary-700 font-medium"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No students found</h3>
            <p className="text-gray-500">Students assigned to you will appear here</p>
          </div>
        )}

        {/* Pagination */}
        {state.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {(state.currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(state.currentPage * ITEMS_PER_PAGE, state.students.length)} of {state.totalPages * ITEMS_PER_PAGE} students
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

      {/* Student Detail Modal */}
      {state.showDetailModal && state.selectedStudent && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50" onClick={closeDetailModal} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-secondary-100 flex items-center justify-center">
                    <span className="text-2xl font-bold text-secondary-600">
                      {state.selectedStudent.full_name?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-secondary-900">{state.selectedStudent.full_name}</h2>
                    <p className="text-sm text-gray-500">{state.selectedStudent.email}</p>
                  </div>
                </div>
                <button onClick={closeDetailModal} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6">
                {/* Stats Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-500">Total Sessions</p>
                    <p className="text-2xl font-bold text-secondary-900">{state.selectedStudent.sessionCount}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-500">Upcoming Sessions</p>
                    <p className="text-2xl font-bold text-blue-600">{state.selectedStudent.upcomingSessions}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-500">Total Paid</p>
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(state.selectedStudent.totalPaid || 0)}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-500">Last Session</p>
                    <p className="text-sm font-medium text-gray-900">
                      {state.selectedStudent.lastSessionDate ? formatDate(state.selectedStudent.lastSessionDate) : '—'}
                    </p>
                  </div>
                </div>

                {/* Tabs for Sessions and Payments */}
                <div className="border-b border-gray-200">
                  <nav className="flex gap-8" aria-label="Tabs">
                    <button
                      className="py-3 px-1 border-b-2 border-secondary-500 font-medium text-sm text-secondary-600"
                    >
                      Recent Sessions ({state.selectedStudent.recentSessions?.length || 0})
                    </button>
                    <button
                      className="py-3 px-1 border-b-2 border-transparent font-medium text-sm text-gray-500 hover:text-gray-700"
                    >
                      Payment History ({state.selectedStudent.recentPayments?.length || 0})
                    </button>
                  </nav>
                </div>

                {/* Recent Sessions */}
                <div className="mt-6">
                  {state.selectedStudent.recentSessions && state.selectedStudent.recentSessions.length > 0 ? (
                    <div className="space-y-3">
                      {state.selectedStudent.recentSessions.map((session) => (
                        <div key={session.id} className="p-4 bg-gray-50 rounded-lg flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-secondary-100 flex items-center justify-center">
                              <svg className="w-6 h-6 text-secondary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{session.title || 'Training Session'}</p>
                              <p className="text-sm text-gray-500">
                                {formatDate(session.booking_date)} • {session.horse_name ? `on ${session.horse_name}` : 'No horse'}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                              session.booking_status === 'completed' ? 'bg-green-100 text-green-700' :
                              session.booking_status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                              session.booking_status === 'cancelled' ? 'bg-red-100 text-red-700' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {session.booking_status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p>No recent sessions</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}