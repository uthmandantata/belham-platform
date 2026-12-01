'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser as supabase, getCurrentUser, getSessionsByDay, bookSession } from '@/lib/supabase-browser';
import { Member, TrainingSession, Booking } from '@/lib/supabase/types';

interface BookingsPageData {
  member: Member | null;
  bookings: Booking[];
  sessions: TrainingSession[];
  loading: boolean;
  activeTab: 'upcoming' | 'past';
}

export default function MemberBookingsPage() {
  const [data, setData] = useState<BookingsPageData>({
    member: null,
    bookings: [],
    sessions: [],
    loading: true,
    activeTab: 'upcoming',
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

      // Get all sessions for booking
      const days: ('Monday'|'Tuesday'|'Wednesday'|'Thursday'|'Friday'|'Saturday'|'Sunday')[] =
        ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      let allSessions: TrainingSession[] = [];
      for (const day of days) {
        const sessions = await getSessionsByDay(day);
        allSessions = [...allSessions, ...sessions];
      }

      // Get member's bookings
      const { data: bookings, error } = await supabase
        .from('bookings')
        .select('*, training_sessions(*)')
        .eq('member_id', member.id)
        .order('booking_date', { ascending: false });

      if (error) {
        console.error('Error fetching bookings:', error);
      }

      setData({
        member,
        bookings: bookings || [],
        sessions: allSessions,
        loading: false,
        activeTab: 'upcoming',
      });
    } catch (error) {
      console.error('Error loading bookings:', error);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  const handleBookSession = async (sessionId: string) => {
    if (!data.member) return;

    const { error } = await bookSession(data.member.id, sessionId);
    if (error) {
      alert(error);
    } else {
      loadData(); // Refresh
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-700';
      case 'pending': return 'bg-amber-100 text-amber-700';
      case 'completed': return 'bg-blue-100 text-blue-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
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

  const upcomingBookings = data.bookings.filter(b =>
    ['pending', 'confirmed'].includes(b.status) && new Date(b.booking_date) >= new Date()
  );
  const pastBookings = data.bookings.filter(b =>
    ['completed', 'cancelled'].includes(b.status) || new Date(b.booking_date) < new Date()
  );

  const currentBookings = data.activeTab === 'upcoming' ? upcomingBookings : pastBookings;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary-900">My Bookings</h1>
        <p className="mt-2 text-gray-600">Manage your training session bookings</p>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-8" aria-label="Booking tabs">
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'upcoming' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'upcoming'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Upcoming ({upcomingBookings.length})
          </button>
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'past' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'past'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Past ({pastBookings.length})
          </button>
        </nav>
      </div>

      {/* Available Sessions for Booking */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-primary-900">Available Sessions</h2>
          <span className="text-sm text-gray-500">
            {data.sessions.filter(s => s.is_active).length} sessions this week
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.sessions
            .filter(s => s.is_active)
            .map((session, index) => {
              const existingBooking = data.bookings.find(
                b => b.session_id === session.id && ['pending', 'confirmed'].includes(b.status)
              );
              const isFull = session.current_enrollment >= session.max_participants;

              return (
                <div
                  key={session.id}
                  className={`bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border ${
                    existingBooking ? 'border-green-200 bg-green-50' : 'border-gray-100'
                  }`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2 py-1 text-xs font-medium bg-primary-100 text-primary-700 rounded-full">
                      {session.day_of_week}
                    </span>
                    {existingBooking && (
                      <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-700 rounded-full">
                        Booked
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-primary-900 mb-2">{session.title}</h3>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{session.description}</p>
                  <div className="flex items-center justify-between text-sm mb-4">
                    <span className="text-gray-500">
                      {formatTime(session.start_time)} - {formatTime(session.end_time)}
                    </span>
                    <span className={`font-medium ${isFull ? 'text-red-600' : 'text-gray-500'}`}>
                      {session.current_enrollment}/{session.max_participants}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                    <span>{session.location.replace('_', ' ')}</span>
                    {session.coach_id && <span>Coach assigned</span>}
                  </div>
                  <button
                    onClick={() => handleBookSession(session.id)}
                    disabled={!!existingBooking || isFull}
                    className={`w-full py-2 rounded-lg font-medium transition-colors text-sm ${
                      existingBooking
                        ? 'bg-green-100 text-green-700 cursor-default'
                        : isFull
                        ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                        : 'bg-primary-600 text-white hover:bg-primary-700'
                    }`}
                  >
                    {existingBooking ? 'Already Booked' : isFull ? 'Session Full' : 'Book Session'}
                  </button>
                </div>
              );
            })}
        </div>
      </div>

      {/* My Bookings List */}
      <div>
        <h2 className="text-2xl font-bold text-primary-900 mb-6">
          {data.activeTab === 'upcoming' ? 'My Upcoming Bookings' : 'Booking History'}
        </h2>

        {currentBookings.length > 0 ? (
          <div className="space-y-4">
            {currentBookings.map((booking, index) => {
              const session = booking.training_sessions as TrainingSession | null;
              return (
                <div
                  key={booking.id}
                  className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="flex-1">
                    {session && (
                      <div className="flex items-center gap-3 mb-2">
                        <span className="px-2 py-1 text-xs font-medium bg-primary-100 text-primary-700 rounded-full">
                          {session.day_of_week}
                        </span>
                        <span className="text-sm text-gray-500">
                          {formatTime(session.start_time)} - {formatTime(session.end_time)}
                        </span>
                      </div>
                    )}
                    <h3 className="font-bold text-primary-900 mb-1">{session?.title || 'Training Session'}</h3>
                    <p className="text-sm text-gray-600">{session?.description || ''}</p>
                    <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
                      <span>{formatDate(booking.booking_date)}</span>
                      {session && <span>{session.location.replace('_', ' ')}</span>}
                      {booking.horse_id && <span>Horse assigned</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(booking.status)}`}>
                      {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      booking.payment_status === 'paid' ? 'bg-green-100 text-green-700' :
                      booking.payment_status === 'refunded' ? 'bg-red-100 text-red-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      {booking.payment_status.charAt(0).toUpperCase() + booking.payment_status.slice(1)}
                    </span>
                    {data.activeTab === 'upcoming' && booking.status !== 'cancelled' && (
                      <button className="text-red-600 hover:text-red-700 text-sm font-medium">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-xl p-12 text-center">
            <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-500">
              {data.activeTab === 'upcoming'
                ? 'No upcoming bookings. Book a session above!'
                : 'No past bookings yet.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}