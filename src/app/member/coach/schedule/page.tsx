'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, TrainingSession, Booking, Horse } from '@/lib/supabase/types';

interface CoachScheduleBooking {
  id: string;
  booking_date: string;
  status: string;
  start_time: string;
  end_time: string;
  title: string;
  member_name?: string;
  horse_name?: string;
}

interface CoachScheduleState {
  loading: boolean;
  coach: Member | null;
  sessions: CoachScheduleBooking[];
  currentWeekStart: Date;
  weekDays: { date: Date; dayName: string; dayNumber: number; isToday: boolean }[];
}

export default function CoachSchedulePage() {
  const [state, setState] = useState<CoachScheduleState>({
    loading: true,
    coach: null,
    sessions: [],
    currentWeekStart: getWeekStart(new Date()),
    weekDays: [],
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

      setState(prev => ({
        ...prev,
        coach: member,
        weekDays: generateWeekDays(prev.currentWeekStart),
      }));

      loadSessions();
    } catch (error) {
      console.error('Error loading initial data:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const loadSessions = async () => {
    const { coach, currentWeekStart } = state;
    if (!coach) return;

    try {
      const weekEnd = new Date(currentWeekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const weekEndStr = weekEnd.toISOString().split('T')[0];
      const weekStartStr = currentWeekStart.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          members!bookings_member_id_fkey(full_name),
          training_sessions!bookings_session_id_fkey(
            *,
            horses!training_sessions_horse_id_fkey(name)
          )
        `)
        .eq('training_sessions.coach_id', coach.id)
        .gte('booking_date', weekStartStr)
        .lte('booking_date', weekEndStr)
        .order('booking_date', { ascending: true })
        .order('training_sessions(start_time)', { ascending: true });

      if (error) {
        console.error('Error fetching bookings:', error);
        return;
      }

      const sessionsWithRelations = (data || []).map(b => ({
        ...b,
        member_name: (b as any).members?.full_name,
        horse_name: (b as any).training_sessions?.horses?.name,
        title: (b as any).training_sessions?.title || 'Training Session',
        start_time: (b as any).training_sessions?.start_time || '00:00',
        end_time: (b as any).training_sessions?.end_time || '00:00',
      }));

      setState(prev => ({ ...prev, sessions: sessionsWithRelations, loading: false }));
    } catch (error) {
      console.error('Error loading sessions:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newWeekStart = new Date(state.currentWeekStart);
    newWeekStart.setDate(newWeekStart.getDate() + (direction === 'prev' ? -7 : 7));
    setState(prev => ({
      ...prev,
      currentWeekStart: newWeekStart,
      weekDays: generateWeekDays(newWeekStart),
    }));
  };

  const goToToday = () => {
    const today = new Date();
    const weekStart = getWeekStart(today);
    setState(prev => ({
      ...prev,
      currentWeekStart: weekStart,
      weekDays: generateWeekDays(weekStart),
    }));
  };

  const getSessionsForDay = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return state.sessions.filter(s => s.booking_date === dateStr);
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
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'completed':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'no_show':
        return 'bg-gray-100 text-gray-700 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-50 border-blue-200';
      case 'completed':
        return 'bg-green-50 border-green-200';
      case 'cancelled':
        return 'bg-red-50 border-red-200';
      case 'no_show':
        return 'bg-gray-50 border-gray-200';
      default:
        return 'bg-gray-50 border-gray-200';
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
          <h1 className="text-3xl font-bold text-secondary-900">Weekly Schedule</h1>
          <p className="mt-2 text-gray-600">View and manage your weekly training schedule</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={goToToday}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Today
          </button>
          <button
            onClick={() => navigateWeek('prev')}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <span className="px-4 py-2 text-gray-700 font-medium">
            {state.currentWeekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} –{' '}
            {new Date(state.currentWeekStart.getTime() + 6 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
          <button
            onClick={() => navigateWeek('next')}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Weekly Grid */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="w-32 px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-100">
                  Time
                </th>
                {state.weekDays.map((day, index) => (
                  <th key={index} className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-100">
                    <div className={`font-semibold text-sm ${day.isToday ? 'text-secondary-600' : 'text-gray-700'}`}>
                      {day.dayName}
                    </div>
                    <div className={`text-lg font-bold ${day.isToday ? 'text-secondary-600' : 'text-gray-900'}`}>
                      {day.dayNumber}
                    </div>
                    {day.isToday && (
                      <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-secondary-100 text-secondary-700 rounded-full">
                        Today
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {generateTimeSlots().map((slot, slotIndex) => (
                <tr key={slotIndex} className="border-b border-gray-100">
                  <td className="w-32 px-4 py-2 text-right text-sm text-gray-500 font-medium border-r border-gray-100">
                    {slot}
                  </td>
                  {state.weekDays.map((day, dayIndex) => (
                    <td key={dayIndex} className="px-2 py-2 border-r border-gray-100 align-top h-32" style={{ minWidth: '160px' }}>
                      <div className="h-full relative">
                        {getSessionsForDay(day.date).map((session) => {
                          const sessionStart = parseTimeToMinutes(session.start_time);
                          const sessionEnd = parseTimeToMinutes(session.end_time);
                          const slotStart = parseTimeToMinutes(slot);
                          const slotEnd = slotStart + 30;

                          // Check if session overlaps with this time slot
                          if (sessionStart < slotEnd && sessionEnd > slotStart) {
                            const topPercent = ((sessionStart - slotStart) / 30) * 100;
                            const heightPercent = Math.max((sessionEnd - sessionStart) / 30 * 100, 30);

                            return (
                              <div
                                key={session.id}
                                className={`absolute left-1 right-1 ${getStatusBg(session.status)} border rounded-lg text-xs p-1.5 cursor-pointer hover:shadow-md transition-shadow z-10`}
                                style={{
                                  top: `${topPercent}%`,
                                  height: `${heightPercent}%`,
                                  minHeight: '40px',
                                }}
                                title={`${session.title || 'Training'} - ${session.member_name || 'Unknown'}`}
                              >
                                <p className="font-medium text-gray-900 truncate">{session.title || 'Training Session'}</p>
                                <p className="truncate text-xs text-gray-600">{session.member_name || 'Unknown'}</p>
                                {session.horse_name && (
                                  <p className="truncate text-xs text-gray-500">{session.horse_name}</p>
                                )}
                                <span className={`inline-block mt-1 px-1.5 py-0.5 text-[10px] font-medium rounded ${getStatusColor(session.status)}`}>
                                  {session.status.replace('_', ' ')}
                                </span>
                              </div>
                            );
                          }
                          return null;
                        })}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <div className="flex flex-wrap gap-4">
            <span className="text-sm font-medium text-gray-700">Status:</span>
            <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 rounded">Scheduled</span>
            <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium bg-green-50 text-green-700 border border-green-200 rounded">Completed</span>
            <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium bg-red-50 text-red-700 border border-red-200 rounded">Cancelled</span>
            <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium bg-gray-50 text-gray-700 border border-gray-200 rounded">No Show</span>
          </div>
        </div>
      </div>

      {/* Upcoming Sessions List (Mobile-friendly) */}
      <div className="mt-8">
        <h2 className="text-xl font-bold text-secondary-900 mb-4">Upcoming This Week</h2>
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          {state.sessions.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {state.sessions.map((session) => (
                <div key={session.id} className="p-4 hover:bg-gray-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${getStatusBg(session.status)}`}>
                      <span className={`text-sm font-medium ${getStatusColor(session.status).replace('border', '').replace('bg-', 'text-')}`}>
                        {session.status.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{session.title || 'Training Session'}</p>
                      <p className="text-sm text-gray-500">
                        {session.member_name || 'Unknown'} • {session.horse_name ? `on ${session.horse_name}` : 'No horse assigned'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 sm:ml-auto">
                    <div className="text-right">
                      <p className="font-medium text-gray-900">
                        {new Date(session.booking_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatTime(session.start_time)} – {formatTime(session.end_time)}
                      </p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(session.status)}`}>
                      {session.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">No sessions this week</h3>
              <p className="text-gray-500">Your schedule is clear for this week</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day; // Sunday = 0
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function generateWeekDays(weekStart: Date): { date: Date; dayName: string; dayNumber: number; isToday: boolean }[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + i);
    days.push({
      date,
      dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: date.getDate(),
      isToday: date.getTime() === today.getTime(),
    });
  }
  return days;
}

function generateTimeSlots(): string[] {
  const slots = [];
  for (let hour = 6; hour <= 21; hour++) {
    slots.push(`${hour.toString().padStart(2, '0')}:00`);
    slots.push(`${hour.toString().padStart(2, '0')}:30`);
  }
  return slots;
}

function parseTimeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}