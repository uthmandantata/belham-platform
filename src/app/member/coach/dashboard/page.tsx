'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, TrainingSession, Horse } from '@/lib/supabase/types';
import Link from 'next/link';

interface CoachDashboardState {
  loading: boolean;
  coach: Member | null;
  stats: {
    totalStudents: number;
    upcomingSessions: number;
    activeHorses: number;
    todaySessions: number;
  };
  upcomingSessions: (TrainingSession & { member_name?: string; horse_name?: string })[];
  todaySessions: (TrainingSession & { member_name?: string; horse_name?: string })[];
  recentStudents: Member[];
}

export default function CoachDashboardPage() {
  const [state, setState] = useState<CoachDashboardState>({
    loading: true,
    coach: null,
    stats: { totalStudents: 0, upcomingSessions: 0, activeHorses: 0, todaySessions: 0 },
    upcomingSessions: [],
    todaySessions: [],
    recentStudents: [],
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));

      const member = await getCurrentUser();
      if (!member || member.role !== 'Coach') {
        window.location.href = '/member/dashboard';
        return;
      }

      setState(prev => ({ ...prev, coach: member }));

      const today = new Date().toISOString().split('T')[0];

      // Fetch data in parallel
      const [
        studentsResult,
        upcomingSessionsResult,
        todaySessionsResult,
        horsesResult,
      ] = await Promise.all([
        // Students assigned to this coach
        supabase
          .from('members')
          .select('*')
          .eq('coach_id', member.id)
          .eq('role', 'Member'),
        // Upcoming sessions for this coach
        supabase
          .from('training_sessions')
          .select(`
            *,
            members!training_sessions_coach_id_fkey(full_name),
            horses!training_sessions_horse_id_fkey(name)
          `)
          .eq('coach_id', member.id)
          .eq('is_active', true)
          .order('day_of_week', { ascending: true })
          .order('start_time', { ascending: true })
          .limit(10),
        // Today's sessions - filter by day of week
        supabase
          .from('training_sessions')
          .select(`
            *,
            members!training_sessions_coach_id_fkey(full_name),
            horses!training_sessions_horse_id_fkey(name)
          `)
          .eq('coach_id', member.id)
          .eq('is_active', true)
          .eq('day_of_week', today)
          .order('start_time', { ascending: true }),
        // Horses assigned to this coach
        supabase
          .from('horses')
          .select('*')
          .eq('coach_id', member.id)
          .eq('status', 'active'),
      ]);

      const students = studentsResult.data || [];
      const upcomingSessions = upcomingSessionsResult.data || [];
      const todaySessions = todaySessionsResult.data || [];
      const horses = horsesResult.data || [];

      // Transform sessions data
      const transformedUpcoming = upcomingSessions.map(s => ({
        ...s,
        member_name: (s as any).members?.full_name,
        horse_name: (s as any).horses?.name,
      }));

      const transformedToday = todaySessions.map(s => ({
        ...s,
        member_name: (s as any).members?.full_name,
        horse_name: (s as any).horses?.name,
      }));

      setState(prev => ({
        ...prev,
        stats: {
          totalStudents: students.length,
          upcomingSessions: transformedUpcoming.length,
          activeHorses: horses.length,
          todaySessions: transformedToday.length,
        },
        upcomingSessions: transformedUpcoming,
        todaySessions: transformedToday,
        recentStudents: students.slice(0, 5),
        loading: false,
      }));
    } catch (error) {
      console.error('Error loading coach dashboard:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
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

  const getSessionStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700';
      case 'inactive':
        return 'bg-gray-100 text-gray-700';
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

  const statCards = [
    {
      title: 'Total Students',
      value: state.stats.totalStudents,
      icon: (
        <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      color: 'bg-primary-100',
      href: '/member/coach/members',
    },
    {
      title: 'Upcoming Sessions',
      value: state.stats.upcomingSessions,
      icon: (
        <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      color: 'bg-blue-100',
      href: '/member/coach/sessions',
    },
    {
      title: 'Today\'s Sessions',
      value: state.stats.todaySessions,
      icon: (
        <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: 'bg-amber-100',
      href: '/member/coach/sessions?date=today',
    },
    {
      title: 'Active Horses',
      value: state.stats.activeHorses,
      icon: (
        <svg className="w-8 h-8 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      color: 'bg-teal-100',
      href: '/member/coach/horses',
    },
  ];

  if (state.loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary-500 border-t-transparent" />
      </div>
    );
  }

  if (!state.coach) return null;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900">Coach Dashboard</h1>
          <p className="mt-2 text-gray-600">Welcome back, Coach {state.coach.full_name}. Here's your overview.</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
            Coach
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="bg-white rounded-xl p-6 border border-gray-100 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">{card.title}</p>
                <p className="text-3xl font-bold text-secondary-900">{card.value}</p>
              </div>
              <div className={`p-3 rounded-lg ${card.color}`}>{card.icon}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Today's Sessions */}
        <div className="bg-white rounded-xl border border-gray-100">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-xl font-bold text-secondary-900">Today's Sessions</h2>
            <Link href="/member/coach/sessions?date=today" className="text-sm text-secondary-600 hover:text-secondary-700 font-medium">
              View All
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {state.todaySessions.length > 0 ? (
              state.todaySessions.map((session) => (
                <div key={session.id} className="p-4 hover:bg-gray-50 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                      <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{session.title || 'Training Session'}</p>
                      <p className="text-sm text-gray-500">
                        {session.member_name || 'Unknown'} • {session.horse_name ? `on ${session.horse_name}` : 'No horse assigned'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">{formatTime(session.start_time)} – {formatTime(session.end_time)}</p>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSessionStatusColor(session.is_active ? 'active' : 'inactive')}`}>
                      {session.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-gray-500">
                <svg className="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p>No sessions scheduled for today</p>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="bg-white rounded-xl border border-gray-100">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-xl font-bold text-secondary-900">Upcoming Sessions</h2>
            <Link href="/member/coach/sessions" className="text-sm text-secondary-600 hover:text-secondary-700 font-medium">
              View All
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {state.upcomingSessions.length > 0 ? (
              state.upcomingSessions.slice(0, 8).map((session) => (
                <div key={session.id} className="p-4 hover:bg-gray-50 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{session.title || 'Training Session'}</p>
                      <p className="text-sm text-gray-500">
                        {session.member_name || 'Unknown'} • {session.day_of_week}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">{formatTime(session.start_time)}</p>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSessionStatusColor(session.is_active ? 'active' : 'inactive')}`}>
                      {session.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-gray-500">
                <svg className="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p>No upcoming sessions</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Students & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
        {/* My Students */}
        <div className="bg-white rounded-xl border border-gray-100">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-xl font-bold text-secondary-900">My Students</h2>
            <Link href="/member/coach/members" className="text-sm text-secondary-600 hover:text-secondary-700 font-medium">
              View All ({state.stats.totalStudents})
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {state.recentStudents.length > 0 ? (
              state.recentStudents.map((student) => (
                <div key={student.id} className="p-4 hover:bg-gray-50 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-secondary-100 flex items-center justify-center">
                      <span className="text-sm font-bold text-secondary-600">
                        {student.full_name?.charAt(0).toUpperCase() || 'U'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{student.full_name}</p>
                      <p className="text-sm text-gray-500">{student.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700">
                      Active
                    </span>
                    <span className="text-xs text-gray-500">
                      {student.plan_id ? student.plan_id.replace('_', ' ') : 'Member'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-gray-500">
                <svg className="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <p>No students assigned yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-xl font-bold text-secondary-900">Quick Actions</h2>
          </div>
          <div className="p-6 space-y-4">
            <Link
              href="/member/coach/sessions/new"
              className="block p-4 bg-secondary-50 border border-secondary-100 rounded-xl hover:bg-secondary-100 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-secondary-600 flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-secondary-900">Schedule New Session</p>
                  <p className="text-sm text-gray-500">Book a training session for a student</p>
                </div>
              </div>
            </Link>

            <Link
              href="/member/coach/horses/new"
              className="block p-4 bg-teal-50 border border-teal-100 rounded-xl hover:bg-teal-100 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-teal-600 flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-teal-900">Add New Horse</p>
                  <p className="text-sm text-gray-500">Register a horse under your supervision</p>
                </div>
              </div>
            </Link>

            <Link
              href="/member/coach/schedule"
              className="block p-4 bg-purple-50 border border-purple-100 rounded-xl hover:bg-purple-100 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-purple-600 flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-purple-900">View Weekly Schedule</p>
                  <p className="text-sm text-gray-500">See your full weekly calendar</p>
                </div>
              </div>
            </Link>

            <Link
              href="/member/coach/members"
              className="block p-4 bg-blue-50 border border-blue-100 rounded-xl hover:bg-blue-100 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-blue-600 flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-blue-900">Manage Students</p>
                  <p className="text-sm text-gray-500">View and manage all your students</p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}