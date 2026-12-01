'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser as supabase, getCurrentUser, createClubhouseBooking } from '@/lib/supabase-browser';
import { Member, ClubhouseBooking, ClubhouseBooking as ClubhouseBookingType } from '@/lib/supabase/types';

interface ClubhousePageData {
  member: Member | null;
  bookings: ClubhouseBooking[];
  loading: boolean;
  showBookModal: boolean;
  activeTab: 'upcoming' | 'past';
}

export default function MemberClubhousePage() {
  const [data, setData] = useState<ClubhousePageData>({
    member: null,
    bookings: [],
    loading: true,
    showBookModal: false,
    activeTab: 'upcoming',
  });

  const [formData, setFormData] = useState({
    area: 'bistro' as 'bistro' | 'long_room' | 'event_space',
    booking_date: '',
    start_time: '',
    end_time: '',
    guest_count: '1',
    occasion: '',
    special_requests: '',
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

      const { data: bookings, error } = await supabase
        .from('clubhouse_bookings')
        .select('*')
        .eq('member_id', member.id)
        .order('booking_date', { ascending: false });

      if (error) console.error('Error fetching clubhouse bookings:', error);

      setData({
        member,
        bookings: (bookings || []) as ClubhouseBooking[],
        loading: false,
        showBookModal: false,
        activeTab: 'upcoming',
      });
    } catch (error) {
      console.error('Error loading clubhouse:', error);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  const handleBookClubhouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data.member) return;

    // Map area to package_name
    const packageMap: Record<string, 'Bistro only' | 'Long Room' | 'Full Venue' | 'Custom'> = {
      bistro: 'Bistro only',
      long_room: 'Long Room',
      event_space: 'Full Venue',
    };

    const { error } = await createClubhouseBooking(data.member.id, {
      event_type: 'Social', // Default event type
      event_date: formData.booking_date,
      event_start_time: formData.start_time,
      event_end_time: formData.end_time,
      expected_guests: parseInt(formData.guest_count),
      package_name: packageMap[formData.area] || 'Bistro only',
      special_requests: formData.special_requests || undefined,
    });

    if (error) {
      alert(error);
      return;
    }

    setData(prev => ({ ...prev, showBookModal: false }));
    setFormData({
      area: 'bistro',
      booking_date: '',
      start_time: '',
      end_time: '',
      guest_count: '1',
      occasion: '',
      special_requests: '',
    });
    loadData();
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;

    const { error } = await (supabase
      .from('clubhouse_bookings') as any)
      .update({ status: 'cancelled' })
      .eq('id', bookingId);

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
      case 'confirmed': return 'bg-green-100 text-green-700';
      case 'pending': return 'bg-amber-100 text-amber-700';
      case 'completed': return 'bg-blue-100 text-blue-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getAreaLabel = (area: string) => {
    switch (area) {
      case 'bistro': return 'Bistro';
      case 'long_room': return 'Long Room';
      case 'event_space': return 'Event Space';
      default: return area;
    }
  };

  const getAreaDescription = (area: string) => {
    switch (area) {
      case 'bistro': return 'Casual dining for up to 20 guests';
      case 'long_room': return 'Elegant dining for up to 50 guests';
      case 'event_space': return 'Events & functions for up to 150 guests';
      default: return '';
    }
  };

  const getAreaPrice = (area: string) => {
    switch (area) {
      case 'bistro': return 1500000; // ₦15,000/hour
      case 'long_room': return 5000000; // ₦50,000/hour
      case 'event_space': return 15000000; // ₦150,000/hour
      default: return 0;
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

  const now = new Date();
  const upcomingBookings = data.bookings.filter((b: ClubhouseBooking) =>
    ['pending', 'confirmed'].includes(b.status) && new Date(`${b.event_date}T${b.event_start_time}`) >= now
  );
  const pastBookings = data.bookings.filter((b: ClubhouseBooking) =>
    ['completed', 'cancelled'].includes(b.status) || new Date(`${b.event_date}T${b.event_start_time}`) < now
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-primary-900">Clubhouse Bookings</h1>
          <p className="mt-2 text-gray-600">Reserve the Bistro, Long Room, or Event Space</p>
        </div>
        <button
          onClick={() => setData(prev => ({ ...prev, showBookModal: true }))}
          className="bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
        >
          New Booking
        </button>
      </div>

      {/* Areas Overview */}
      <div className="mb-10">
        <h2 className="text-2xl font-bold text-primary-900 mb-6">Available Spaces</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(['bistro', 'long_room', 'event_space'] as const).map((area, index) => (
            <div
              key={area}
              className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xl font-bold text-primary-900">{getAreaLabel(area)}</h3>
                <span className="px-2 py-1 text-xs font-medium bg-primary-100 text-primary-700 rounded-full">
                  ₦{(getAreaPrice(area) / 100000).toLocaleString()}k/hr
                </span>
              </div>
              <p className="text-gray-600 mb-4">{getAreaDescription(area)}</p>
              <ul className="space-y-2 text-sm text-gray-500">
                {area === 'bistro' && (
                  <>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Casual indoor/outdoor seating</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Full bar & kitchen access</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Polo field views</li>
                  </>
                )}
                {area === 'long_room' && (
                  <>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Formal dining with fireplace</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Private bar service</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Historic polo memorabilia walls</li>
                  </>
                )}
                {area === 'event_space' && (
                  <>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Flexible layout configurations</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>AV equipment & stage available</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>Catering kitchen access</li>
                  </>
                )}
              </ul>
            </div>
          ))}
        </div>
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

      {/* Bookings List */}
      {(() => {
        const currentBookings = data.activeTab === 'upcoming' ? upcomingBookings : pastBookings;
        if (currentBookings.length > 0) {
          return (
        <div className="space-y-4">
          {currentBookings.map((booking, index) => (
            <div
              key={booking.id}
              className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-3">
                  <h3 className="text-xl font-bold text-primary-900">{booking.package_name}</h3>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(booking.status)}`}>
                    {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                  </span>
                  {booking.event_type && (
                    <span className="px-2 py-1 text-xs font-medium bg-secondary-100 text-secondary-700 rounded-full">
                      {booking.event_type}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-6 text-sm text-gray-600 mb-2">
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {formatDate(booking.event_date)}
                  </span>
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {formatTime(booking.event_start_time)} - {formatTime(booking.event_end_time)}
                  </span>
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    {booking.expected_guests} guests
                  </span>
                </div>

                {booking.special_requests && (
                  <p className="text-sm text-gray-500 italic">"{booking.special_requests}"</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm text-gray-500">Total</p>
                  <p className="font-bold text-primary-900">
                    ₦{(booking.package_price_cents / 100).toLocaleString()}
                  </p>
                </div>
                {data.activeTab === 'upcoming' && booking.status !== 'cancelled' && (
                  <button
                    onClick={() => handleCancelBooking(booking.id)}
                    className="text-red-600 hover:text-red-700 text-sm font-medium"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        );
      } else {
        return (
        <div className="bg-white rounded-xl p-12 text-center">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            {data.activeTab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings'}
          </h3>
          <p className="text-gray-500 mb-6">
            {data.activeTab === 'upcoming'
              ? 'Reserve a space for your next gathering'
              : 'Your booking history will appear here'}
          </p>
          <button
            onClick={() => setData(prev => ({ ...prev, showBookModal: true }))}
            className="bg-primary-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
          >
            Make a Booking
          </button>
        </div>
        );
      }
    })()}

      {/* Book Clubhouse Modal */}
      {data.showBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary-900">New Clubhouse Booking</h2>
              <button
                onClick={() => setData(prev => ({ ...prev, showBookModal: false }))}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleBookClubhouse} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Area *</label>
                <select
                  value={formData.area}
                  onChange={e => setFormData(prev => ({ ...prev, area: e.target.value as 'bistro' | 'long_room' | 'event_space' }))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="bistro">Bistro - ₦15,000/hr (Casual, up to 20 guests)</option>
                  <option value="long_room">Long Room - ₦50,000/hr (Formal, up to 50 guests)</option>
                  <option value="event_space">Event Space - ₦150,000/hr (Events, up to 150 guests)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Booking Date *</label>
                <input
                  type="date"
                  value={formData.booking_date}
                  onChange={e => setFormData(prev => ({ ...prev, booking_date: e.target.value }))}
                  required
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Start Time *</label>
                  <input
                    type="time"
                    value={formData.start_time}
                    onChange={e => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                    required
                    min="07:00"
                    max="22:00"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End Time *</label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={e => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                    required
                    min="08:00"
                    max="23:00"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Number of Guests *</label>
                <input
                  type="number"
                  value={formData.guest_count}
                  onChange={e => setFormData(prev => ({ ...prev, guest_count: e.target.value }))}
                  required
                  min="1"
                  max="150"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="10"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Occasion</label>
                <select
                  value={formData.occasion}
                  onChange={e => setFormData(prev => ({ ...prev, occasion: e.target.value }))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">Select occasion (optional)</option>
                  <option value="birthday">Birthday</option>
                  <option value="anniversary">Anniversary</option>
                  <option value="corporate">Corporate Event</option>
                  <option value="wedding">Wedding/Reception</option>
                  <option value="networking">Networking</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Special Requests</label>
                <textarea
                  value={formData.special_requests}
                  onChange={e => setFormData(prev => ({ ...prev, special_requests: e.target.value }))}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  placeholder="Dietary requirements, decoration, AV needs, etc."
                />
              </div>

              {/* Price Estimate */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h4 className="font-medium text-gray-900 mb-2">Estimated Cost</h4>
                <div className="text-sm text-gray-600 space-y-1">
                  <div className="flex justify-between">
                    <span>Hourly rate ({getAreaLabel(formData.area)})</span>
                    <span>₦{(getAreaPrice(formData.area) / 100).toLocaleString()}/hr</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Duration</span>
                    <span>
                      {formData.start_time && formData.end_time
                        ? `${((new Date(`2000-01-01T${formData.end_time}`).getTime() - new Date(`2000-01-01T${formData.start_time}`).getTime()) / 3600000).toFixed(1)} hours`
                        : 'Select times'}
                    </span>
                  </div>
                  {formData.start_time && formData.end_time && (
                    <div className="flex justify-between border-t border-gray-200 pt-2 font-medium">
                      <span>Estimated Total</span>
                      <span>
                        ₦{(
                          (getAreaPrice(formData.area) *
                            ((new Date(`2000-01-01T${formData.end_time}`).getTime() - new Date(`2000-01-01T${formData.start_time}`).getTime()) / 3600000)
                          ) / 100
                        ).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setData(prev => ({ ...prev, showBookModal: false }))}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
                >
                  Book Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}