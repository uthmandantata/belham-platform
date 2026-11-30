'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser as supabase, getCurrentUser, getActivePlans, getSessionsByDay, getUpcomingMatches, getGuestsByMember } from '@/lib/supabase-browser';
import { Member, MembershipPlan, TrainingSession, Match, Guest } from '@/lib/supabase/types';

interface DashboardData {
  member: Member | null;
  plan: MembershipPlan | null;
  upcomingSessions: TrainingSession[];
  upcomingMatches: Match[];
  guests: Guest[];
  loading: boolean;
}

export default function MemberDashboard() {
  const [data, setData] = useState<DashboardData>({
    member: null,
    plan: null,
    upcomingSessions: [],
    upcomingMatches: [],
    guests: [],
    loading: true,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setData(prev => ({ ...prev, loading: true }));

      // Get current user
      const member = await getCurrentUser();
      if (!member) {
        window.location.href = '/login';
        return;
      }

      // Get membership plan
      let plan = null;
      if (member.membership_plan) {
        plan = member.membership_plan;
      } else {
        const plans = await getActivePlans();
        plan = plans.find(p => p.name === member.membership_plan?.name) || null;
      }

      // Get upcoming sessions (next 7 days)
      const days: ('Monday'|'Tuesday'|'Wednesday'|'Thursday'|'Friday'|'Saturday'|'Sunday')[] =
        ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      let allSessions: TrainingSession[] = [];
      for (const day of days) {
        const sessions = await getSessionsByDay(day);
        allSessions = [...allSessions, ...sessions];
      }

      // Get upcoming matches
      const matches = await getUpcomingMatches();

      // Get guests
      const guests = await getGuestsByMember(member.id);

      setData({
        member,
        plan,
        upcomingSessions: allSessions.slice(0, 4),
        upcomingMatches: matches.slice(0, 3),
        guests: guests.slice(0, 5),
        loading: false,
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(cents / 100);
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  if (data.loading) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
        </div>
      </main>
    );
  }

  if (!data.member) {
    return null; // Will redirect to login
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="text-2xl font-bold text-primary-600">
              Belham Equestrian Centre
            </Link>
            <div className="flex items-center gap-6">
              <Link href="/member/bookings" className="text-sm text-gray-500 hover:text-primary-600">My Bookings</Link>
              <Link href="/member/horses" className="text-sm text-gray-500 hover:text-primary-600">My Horses</Link>
              <Link href="/member/matches" className="text-sm text-gray-500 hover:text-primary-600">Matches</Link>
              <Link href="/member/livery" className="text-sm text-gray-500 hover:text-primary-600">Livery</Link>
              <Link href="/member/clubhouse" className="text-sm text-gray-500 hover:text-primary-600">Clubhouse</Link>
              <Link href="/member/profile" className="text-sm text-gray-500 hover:text-primary-600">Profile</Link>
              <span className="px-3 py-1 text-xs font-medium bg-primary-100 text-primary-700 rounded-full capitalize">
                {data.member.role?.toLowerCase() || 'member'}
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* Dashboard Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-primary-900">
            Welcome back, {data.member.full_name.split(' ')[0]}!
          </h1>
          <p className="mt-2 text-gray-600">
            Here&apos;s an overview of your membership and upcoming activities.
          </p>
        </div>

        {/* Membership Card */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-8 text-white">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="px-3 py-1 text-sm font-medium bg-white/20 rounded-full">
                    {data.plan?.name || 'No Active Plan'}
                  </span>
                  {data.member.plan_id && (
                    <span className="px-3 py-1 text-sm font-medium bg-green-500/30 text-green-100 rounded-full">
                      Active
                    </span>
                  )}
                </div>
                <h2 className="text-2xl md:text-3xl font-bold">
                  {data.plan ? formatCurrency(data.plan.price_cents) + '/' + data.plan.billing_cycle : 'Select a plan'}
                </h2>
                {data.plan && (
                  <p className="mt-2 text-primary-100">
                    {data.plan.benefits.slice(0, 3).join(' • ')}
                    {data.plan.benefits.length > 3 && ' • ...'}
                  </p>
                )}
              </div>
              {data.member.plan_id ? (
                <Link
                  href="/member/profile"
                  className="bg-white/20 hover:bg-white/30 px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Manage Membership
                </Link>
              ) : (
                <Link
                  href="/become-member"
                  className="bg-white text-primary-600 hover:bg-primary-50 px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Choose a Plan
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary-100 rounded-xl">
                <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Upcoming Sessions</p>
                <p className="text-2xl font-bold text-primary-900">{data.upcomingSessions.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 rounded-xl">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Upcoming Matches</p>
                <p className="text-2xl font-bold text-primary-900">{data.upcomingMatches.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-xl">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Registered Guests</p>
                <p className="text-2xl font-bold text-primary-900">{data.guests.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-100 rounded-xl">
                <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Member Since</p>
                <p className="text-2xl font-bold text-primary-900">
                  {data.member.created_at ? new Date(data.member.created_at).getFullYear() : '2026'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming Training Sessions */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-primary-900">Upcoming Training Sessions</h2>
            <Link href="/member/bookings" className="text-primary-600 hover:text-primary-700 font-medium">
              View All →
            </Link>
          </div>

          {data.upcomingSessions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.upcomingSessions.map((session, index) => (
                <div
                  key={session.id}
                  className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span className="px-2 py-1 text-xs font-medium bg-primary-100 text-primary-700 rounded-full">
                      {session.day_of_week}
                    </span>
                    <span className="text-sm text-gray-500">
                      {formatTime(session.start_time)} - {formatTime(session.end_time)}
                    </span>
                  </div>
                  <h3 className="font-bold text-primary-900 mb-2">{session.title}</h3>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{session.description}</p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                      {session.location.replace('_', ' ')}
                    </span>
                    <span className="text-gray-500">
                      {session.current_enrollment}/{session.max_participants} booked
                    </span>
                  </div>
                  <Link
                    href={`/member/bookings?session=${session.id}`}
                    className="mt-4 block text-center bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
                  >
                    Book Session
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl p-12 text-center">
              <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-500">No upcoming training sessions</p>
              <Link href="/polo" className="mt-4 inline-block text-primary-600 hover:underline">
                View Training Schedule
              </Link>
            </div>
          )}
        </div>

        {/* Upcoming Matches */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-primary-900">Upcoming Matches & Tournaments</h2>
            <Link href="/member/matches" className="text-primary-600 hover:text-primary-700 font-medium">
              View All →
            </Link>
          </div>

          {data.upcomingMatches.length > 0 ? (
            <div className="space-y-4">
              {data.upcomingMatches.map((match, index) => (
                <Link
                  key={match.id}
                  href={`/member/matches/${match.id}`}
                  className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 flex items-center gap-6"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="p-4 bg-purple-100 rounded-xl">
                    <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-bold text-primary-900">{match.title}</h3>
                      <span className="px-2 py-1 text-xs font-medium bg-purple-100 text-purple-700 rounded-full capitalize">
                        {match.match_type.toLowerCase()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{match.description}</p>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                      <span>{new Date(match.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
                      <span>{formatTime(match.start_time)} - {formatTime(match.end_time)}</span>
                      {match.entry_fee_cents > 0 && (
                        <span className="text-primary-600 font-medium">
                          Entry: {formatCurrency(match.entry_fee_cents)}
                        </span>
                      )}
                    </div>
                  </div>
                  <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl p-12 text-center">
              <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <p className="text-gray-500">No upcoming matches</p>
              <Link href="/events" className="mt-4 inline-block text-primary-600 hover:underline">
                View Events Calendar
              </Link>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-2xl font-bold text-primary-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              href="/member/bookings/new"
              className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 text-center group"
            >
              <div className="p-3 bg-primary-100 rounded-xl mx-auto mb-4 w-fit group-hover:bg-primary-600 group-hover:text-white transition-colors">
                <svg className="w-6 h-6 text-primary-600 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="font-semibold text-primary-900">Book Session</h3>
              <p className="text-sm text-gray-500 mt-1">Reserve training time</p>
            </Link>

            <Link
              href="/member/horses/new"
              className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 text-center group"
            >
              <div className="p-3 bg-green-100 rounded-xl mx-auto mb-4 w-fit group-hover:bg-green-600 group-hover:text-white transition-colors">
                <svg className="w-6 h-6 text-green-600 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <h3 className="font-semibold text-primary-900">Add Horse</h3>
              <p className="text-sm text-gray-500 mt-1">Register your horse</p>
            </Link>

            <Link
              href="/member/guests/new"
              className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 text-center group"
            >
              <div className="p-3 bg-amber-100 rounded-xl mx-auto mb-4 w-fit group-hover:bg-amber-600 group-hover:text-white transition-colors">
                <svg className="w-6 h-6 text-amber-600 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <h3 className="font-semibold text-primary-900">Invite Guest</h3>
              <p className="text-sm text-gray-500 mt-1">Add guest pass</p>
            </Link>

            <Link
              href="/member/clubhouse/new"
              className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 text-center group"
            >
              <div className="p-3 bg-purple-100 rounded-xl mx-auto mb-4 w-fit group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <svg className="w-6 h-6 text-purple-600 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 22V9" />
                </svg>
              </div>
              <h3 className="font-semibold text-primary-900">Book Clubhouse</h3>
              <p className="text-sm text-gray-500 mt-1">Reserve Bistro/Long Room</p>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}