'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser as supabase, getCurrentUser, addGuest } from '@/lib/supabase-browser';
import { Member, Guest, GuestPass } from '@/lib/supabase/types';

interface GuestsPageData {
  member: Member | null;
  guests: Guest[];
  passes: GuestPass[];
  loading: boolean;
  showAddModal: boolean;
  activeTab: 'guests' | 'passes';
}

export default function MemberGuestsPage() {
  const [data, setData] = useState<GuestsPageData>({
    member: null,
    guests: [],
    passes: [],
    loading: true,
    showAddModal: false,
    activeTab: 'guests',
  });

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    relationship: '',
    purpose: '',
    visit_date: '',
    visit_time: '',
    duration_hours: '2',
    horse_id: '',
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

      // Get guests
      const { data: guests, error: guestsError } = await supabase
        .from('guests')
        .select('*')
        .eq('member_id', member.id)
        .order('created_at', { ascending: false });

      // Get guest passes
      const { data: passes, error: passesError } = await supabase
        .from('guest_passes')
        .select('*')
        .eq('member_id', member.id)
        .order('created_at', { ascending: false });

      if (guestsError) console.error('Error fetching guests:', guestsError);
      if (passesError) console.error('Error fetching guest passes:', passesError);

      setData({
        member,
        guests: guests || [],
        passes: passes || [],
        loading: false,
        showAddModal: false,
        activeTab: 'guests',
      });
    } catch (error) {
      console.error('Error loading guests:', error);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data.member) return;

    const { error } = await addGuest(data.member.id, {
      full_name: formData.full_name,
      email: formData.email || null,
      phone: formData.phone || null,
      relationship: formData.relationship,
      purpose: formData.purpose,
      visit_date: formData.visit_date,
      visit_time: formData.visit_time,
      duration_hours: parseInt(formData.duration_hours),
      horse_id: formData.horse_id || null,
    });

    if (error) {
      alert(error);
      return;
    }

    setData(prev => ({ ...prev, showAddModal: false, activeTab: 'guests' }));
    setFormData({
      full_name: '',
      email: '',
      phone: '',
      relationship: '',
      purpose: '',
      visit_date: '',
      visit_time: '',
      duration_hours: '2',
      horse_id: '',
    });
    loadData();
  };

  const handleCreatePass = async () => {
    if (!data.member) return;

    const { error } = await supabase
      .from('guest_passes')
      .insert({
        member_id: data.member.id,
        pass_type: 'day',
        visits_remaining: 1,
        valid_from: new Date().toISOString().split('T')[0],
        valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        price_paid: 2500000, // ₦25,000 in kobo
        status: 'active',
      });

    if (error) {
      alert(error.message);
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

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-700';
      case 'pending': return 'bg-amber-100 text-amber-700';
      case 'checked_in': return 'bg-blue-100 text-blue-700';
      case 'completed': return 'bg-gray-100 text-gray-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPassStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-700';
      case 'used': return 'bg-gray-100 text-gray-700';
      case 'expired': return 'bg-red-100 text-red-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPurposeLabel = (purpose: string) => {
    switch (purpose) {
      case 'spectating': return 'Spectating';
      case 'riding': return 'Riding';
      case 'lesson': return 'Lesson';
      case 'event': return 'Event';
      case 'dining': return 'Dining/Clubhouse';
      case 'other': return 'Other';
      default: return purpose;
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

  // Separate upcoming and past guests
  const now = new Date();
  const upcomingGuests = data.guests.filter(g =>
    ['pending', 'approved'].includes(g.status) && new Date(`${g.visit_date}T${g.visit_time}`) >= now
  );
  const pastGuests = data.guests.filter(g =>
    ['completed', 'cancelled', 'rejected'].includes(g.status) || new Date(`${g.visit_date}T${g.visit_time}`) < now
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-primary-900">Guest Management</h1>
          <p className="mt-2 text-gray-600">Register guests and manage guest passes</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setData(prev => ({ ...prev, showAddModal: true, activeTab: 'guests' }))}
            className="bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
          >
            Register Guest
          </button>
          <button
            onClick={handleCreatePass}
            className="bg-secondary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-secondary-700 transition-colors"
          >
            Buy Day Pass (₦25,000)
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-8" aria-label="Guest tabs">
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'guests' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'guests'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Guest Visits ({data.guests.length})
          </button>
          <button
            onClick={() => setData(prev => ({ ...prev, activeTab: 'passes' }))}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              data.activeTab === 'passes'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Guest Passes ({data.passes.length})
          </button>
        </nav>
      </div>

      {/* Guest Visits Tab */}
      {data.activeTab === 'guests' && (
        <div>
          {/* Upcoming Visits */}
          {upcomingGuests.length > 0 && (
            <div className="mb-10">
              <h2 className="text-2xl font-bold text-primary-900 mb-6">Upcoming Visits</h2>
              <div className="space-y-4">
                {upcomingGuests.map((guest, index) => (
                  <div
                    key={guest.id}
                    className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-bold text-primary-900">{guest.full_name}</h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(guest.status)}`}>
                          {guest.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mb-2">
                        {guest.relationship} • {getPurposeLabel(guest.purpose)}
                      </p>
                      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {formatDate(guest.visit_date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {formatTime(guest.visit_time)} ({guest.duration_hours}h)
                        </span>
                        {guest.email && (
                          <span className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            {guest.email}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {guest.status === 'approved' && (
                        <button className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-sm font-medium hover:bg-blue-200 transition-colors">
                          Check In
                        </button>
                      )}
                      {guest.status === 'pending' && (
                        <button className="text-red-600 hover:text-red-700 text-sm font-medium">
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Past Visits */}
          <div>
            <h2 className="text-2xl font-bold text-primary-900 mb-6">
              {upcomingGuests.length > 0 ? 'Past Visits' : 'All Visits'}
            </h2>
            {pastGuests.length > 0 ? (
              <div className="space-y-4">
                {pastGuests.map((guest, index) => (
                  <div
                    key={guest.id}
                    className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-bold text-primary-900">{guest.full_name}</h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(guest.status)}`}>
                          {guest.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mb-2">
                        {guest.relationship} • {getPurposeLabel(guest.purpose)}
                      </p>
                      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {formatDate(guest.visit_date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {formatTime(guest.visit_time)} ({guest.duration_hours}h)
                        </span>
                      </div>
                    </div>
                    <span className="text-sm text-gray-500">
                      {guest.checked_in_at ? `Checked in: ${new Date(guest.checked_in_at).toLocaleTimeString()}` : 'No check-in'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl p-12 text-center">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No guest visits yet</h3>
                <p className="text-gray-500 mb-6">Register your first guest visit</p>
                <button
                  onClick={() => setData(prev => ({ ...prev, showAddModal: true, activeTab: 'guests' }))}
                  className="bg-primary-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
                >
                  Register Guest
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Guest Passes Tab */}
      {data.activeTab === 'passes' && (
        <div>
          {data.passes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.passes.map((pass, index) => (
                <div
                  key={pass.id}
                  className={`bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border ${
                    pass.status === 'active' ? 'border-green-200' : 'border-gray-100'
                  }`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="px-2 py-1 text-xs font-medium bg-secondary-100 text-secondary-700 rounded-full">
                      {pass.pass_type} pass
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPassStatusColor(pass.status)}`}>
                      {pass.status}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Visits Remaining</span>
                      <span className="font-bold text-2xl text-primary-900">{pass.visits_remaining}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Valid From</span>
                      <span className="font-medium">{formatDate(pass.valid_from)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Valid Until</span>
                      <span className="font-medium">{formatDate(pass.valid_until)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Price Paid</span>
                      <span className="font-medium">₦{(pass.price_paid / 100).toLocaleString()}</span>
                    </div>
                    {pass.used_at && (
                      <div className="flex justify-between text-sm text-gray-600">
                        <span>Last Used</span>
                        <span className="font-medium">{formatDate(pass.used_at)}</span>
                      </div>
                    )}
                  </div>

                  {pass.status === 'active' && pass.visits_remaining > 0 && (
                    <button className="w-full mt-4 bg-primary-600 text-white py-2 rounded-lg font-medium hover:bg-primary-700 transition-colors">
                      Use Pass
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl p-12 text-center">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">No guest passes</h3>
              <p className="text-gray-500 mb-6">Purchase a day pass for your guests</p>
              <button
                onClick={handleCreatePass}
                className="bg-secondary-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-secondary-700 transition-colors"
              >
                Buy Day Pass (₦25,000)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add Guest Modal */}
      {data.showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary-900">Register Guest Visit</h2>
              <button
                onClick={() => setData(prev => ({ ...prev, showAddModal: false }))}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddGuest} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={e => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Jane Smith"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="jane@email.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="+234 800 000 0000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Relationship *</label>
                <input
                  type="text"
                  value={formData.relationship}
                  onChange={e => setFormData(prev => ({ ...prev, relationship: e.target.value }))}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Friend / Family / Business Associate"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Purpose of Visit *</label>
                <select
                  value={formData.purpose}
                  onChange={e => setFormData(prev => ({ ...prev, purpose: e.target.value }))}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">Select purpose</option>
                  <option value="spectating">Spectating</option>
                  <option value="riding">Riding</option>
                  <option value="lesson">Lesson</option>
                  <option value="event">Event</option>
                  <option value="dining">Dining/Clubhouse</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Visit Date *</label>
                  <input
                    type="date"
                    value={formData.visit_date}
                    onChange={e => setFormData(prev => ({ ...prev, visit_date: e.target.value }))}
                    required
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Visit Time *</label>
                  <input
                    type="time"
                    value={formData.visit_time}
                    onChange={e => setFormData(prev => ({ ...prev, visit_time: e.target.value }))}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Duration (hours) *</label>
                  <select
                    value={formData.duration_hours}
                    onChange={e => setFormData(prev => ({ ...prev, duration_hours: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="1">1 hour</option>
                    <option value="2">2 hours</option>
                    <option value="3">3 hours</option>
                    <option value="4">4 hours</option>
                    <option value="6">6 hours</option>
                    <option value="8">Full day (8 hours)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Horse (if riding)</label>
                  <select
                    value={formData.horse_id}
                    onChange={e => setFormData(prev => ({ ...prev, horse_id: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">Select horse</option>
                  </select>
                </div>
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
                  Register Guest
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}