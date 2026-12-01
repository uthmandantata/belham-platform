'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser as supabase, getCurrentUser, registerForMatch } from '@/lib/supabase-browser';
import { Member, Match, MatchRegistration } from '@/lib/supabase/types';

interface MatchesPageData {
  member: Member | null;
  matches: Match[];
  registrations: MatchRegistration[];
  loading: boolean;
  activeTab: 'upcoming' | 'past';
}

export default function MemberMatchesPage() {
  const [data, setData] = useState<MatchesPageData>({
    member: null,
    matches: [],
    registrations: [],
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

      // Get all upcoming matches
      const { data: matches, error: matchesError } = await supabase
        .from('matches')
        .select('*')
        .eq('is_active', true)
        .gte('match_date', new Date().toISOString().split('T')[0])
        .order('match_date', { ascending: true });

      // Get member's registrations
      const { data: registrations, error: regError } = await supabase
        .from('match_registrations')
        .select('*, matches(*)')
        .eq('member_id', member.id)
        .order('created_at', { ascending: false });

      if (matchesError) console.error('Error fetching matches:', matchesError);
      if (regError) console.error('Error fetching registrations:', regError);

      setData({
        member,
        matches: (matches || []) as Match[],
        registrations: (registrations || []) as MatchRegistration[],
        loading: false,
        activeTab: 'upcoming',
      });
    } catch (error) {
      console.error('Error loading matches:', error);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  const handleRegister = async (matchId: string) => {
    if (!data.member) return;

    const { error } = await registerForMatch(data.member.id, matchId);
    if (error) {
      alert(error);
    } else {
      loadData();
    }
  };

  const handleCancelRegistration = async (registrationId: string) => {
    if (!confirm('Are you sure you want to cancel your registration?')) return;

    const { error } = await supabase
      .from('match_registrations')
      .delete()
      .eq('id', registrationId);

    if (error) {
      alert(error.message);
    } else {
      loadData();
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
      case 'upcoming': return 'bg-blue-100 text-blue-700';
      case 'completed': return 'bg-green-100 text-green-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getRegStatusColor = (status: string) => {
    switch (status) {
      case 'registered': return 'bg-green-100 text-green-700';
      case 'confirmed': return 'bg-blue-100 text-blue-700';
      case 'waitlisted': return 'bg-amber-100 text-amber-700';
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

  const upcomingMatches = data.matches.filter((m: Match) =>
    m.status === 'upcoming' && new Date(m.date) >= new Date()
  );
  const pastMatches = data.matches.filter((m: Match) =>
    m.status !== 'upcoming' || new Date(m.date) < new Date()
  );

  const myRegistrations = data.registrations.filter((r) =>
    r.matches && ['upcoming'].includes((r.matches as Match).status)
  );
  const pastRegistrations = data.registrations.filter((r) =>
    r.matches && ['completed', 'cancelled'].includes((r.matches as Match).status)
  );

  const currentMatches = data.activeTab === 'upcoming' ? upcomingMatches : pastMatches;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary-900">Matches & Tournaments</h1>
        <p className="mt-2 text-gray-600">Register for upcoming matches and view your tournament history</p>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-8" aria-label="Match tabs">
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'upcoming' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'upcoming'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Upcoming ({upcomingMatches.length})
          </button>
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'past' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'past'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Past ({pastMatches.length})
          </button>
        </nav>
      </div>

      {/* Available Matches */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-primary-900">
            {data.activeTab === 'upcoming' ? 'Available Matches' : 'Past Matches'}
          </h2>
        </div>

        {currentMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentMatches.map((match, index) => {
              const myReg = data.registrations.find(r => r.match_id === match.id);
              const currentTeams = match.current_teams ?? 0;
              const maxTeams = match.max_teams ?? 0;
              const isFull = currentTeams >= maxTeams;

              return (
                <div
                  key={match.id}
                  className={`bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border ${
                    myReg ? 'border-green-200 bg-green-50' : 'border-gray-100'
                  }`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2 py-1 text-xs font-medium bg-secondary-100 text-secondary-700 rounded-full">
                      {match.match_type.replace('_', ' ')}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(match.status)}`}>
                      {match.status}
                    </span>
                  </div>

                  <h3 className="font-bold text-primary-900 mb-2">{match.title}</h3>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{match.description}</p>

                  <div className="space-y-2 text-sm text-gray-600 mb-4">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>{formatDate(match.date)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{formatTime(match.start_time)} - {formatTime(match.end_time)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>{match.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span>{currentTeams}/{maxTeams} teams</span>
                    </div>
                    {match.entry_fee_cents > 0 && (
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>₦{(match.entry_fee_cents / 100).toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    {myReg ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRegStatusColor(myReg.status)}`}>
                            {myReg.status.charAt(0).toUpperCase() + myReg.status.slice(1)}
                          </span>
                          {myReg.horse_id && <span className="text-sm text-gray-500">Horse assigned</span>}
                        </div>
                        {myReg.status !== 'cancelled' && match.status === 'upcoming' && (
                          <button
                            onClick={() => handleCancelRegistration(myReg.id)}
                            className="w-full text-red-600 hover:text-red-700 text-sm font-medium py-2"
                          >
                            Cancel Registration
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        onClick={() => handleRegister(match.id)}
                        disabled={isFull || match.status !== 'upcoming'}
                        className={`w-full py-2 rounded-lg font-medium transition-colors text-sm ${
                          isFull || match.status !== 'upcoming'
                            ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                            : 'bg-primary-600 text-white hover:bg-primary-700'
                        }`}
                      >
                        {isFull ? 'Match Full' : match.status !== 'upcoming' ? 'Registration Closed' : 'Register'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-xl p-12 text-center">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              {data.activeTab === 'upcoming' ? 'No upcoming matches' : 'No past matches'}
            </h3>
            <p className="text-gray-500">
              {data.activeTab === 'upcoming'
                ? 'Check back soon for new tournaments!'
                : 'Your match history will appear here.'}
            </p>
          </div>
        )}

        {/* My Registrations Section for Upcoming Tab */}
        {data.activeTab === 'upcoming' && myRegistrations.length > 0 && (
          <div className="mt-10">
            <h2 className="text-2xl font-bold text-primary-900 mb-6">My Registrations</h2>
            <div className="space-y-4">
              {myRegistrations.map((reg, index) => {
                const match = reg.matches as Match;
                return (
                  <div
                    key={reg.id}
                    className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="px-2 py-1 text-xs font-medium bg-secondary-100 text-secondary-700 rounded-full">
                          {match.match_type.replace('_', ' ')}
                        </span>
                        <span className="text-sm text-gray-500">
                          {formatTime(match.start_time)} - {formatTime(match.end_time)}
                        </span>
                      </div>
                      <h3 className="font-bold text-primary-900 mb-1">{match.title}</h3>
                      <p className="text-sm text-gray-600">{match.description}</p>
                      <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
                        <span>{formatDate(match.date)}</span>
                        <span>{match.venue}</span>
                        {reg.horse_id && <span>Horse assigned</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRegStatusColor(reg.status)}`}>
                        {reg.status.charAt(0).toUpperCase() + reg.status.slice(1)}
                      </span>
                      <button
                        onClick={() => handleCancelRegistration(reg.id)}
                        className="text-red-600 hover:text-red-700 text-sm font-medium"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}