'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser as supabase, getCurrentUser, updateMemberProfile } from '@/lib/supabase-browser';
import { Member } from '@/lib/supabase/types';

interface ProfilePageData {
  member: Member | null;
  loading: boolean;
  saving: boolean;
  message: { type: 'success' | 'error'; text: string } | null;
}

export default function MemberProfilePage() {
  const [data, setData] = useState<ProfilePageData>({
    member: null,
    loading: true,
    saving: false,
    message: null,
  });

  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    date_of_birth: '',
    gender: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relationship: '',
    riding_experience: 'beginner' as 'beginner' | 'intermediate' | 'advanced',
    preferred_discipline: '',
    medical_conditions: '',
    allergies: '',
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

      setFormData({
        full_name: member.full_name,
        phone: member.phone || '',
        date_of_birth: member.date_of_birth || '',
        gender: member.gender || '',
        address: member.address || '',
        emergency_contact_name: member.emergency_contact_name || '',
        emergency_contact_phone: member.emergency_contact_phone || '',
        emergency_contact_relationship: member.emergency_contact_relationship || '',
        riding_experience: member.riding_experience || 'beginner',
        preferred_discipline: member.preferred_discipline || '',
        medical_conditions: member.medical_conditions || '',
        allergies: member.allergies || '',
      });

      setData({
        member,
        loading: false,
        saving: false,
        message: null,
      });
    } catch (error) {
      console.error('Error loading profile:', error);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data.member) return;

    setData(prev => ({ ...prev, saving: true, message: null }));

    try {
      const { error } = await updateMemberProfile(data.member.id, {
        full_name: formData.full_name,
        phone: formData.phone || null,
        date_of_birth: formData.date_of_birth || null,
        gender: formData.gender || null,
        address: formData.address || null,
        emergency_contact_name: formData.emergency_contact_name || null,
        emergency_contact_phone: formData.emergency_contact_phone || null,
        emergency_contact_relationship: formData.emergency_contact_relationship || null,
        riding_experience: formData.riding_experience,
        preferred_discipline: formData.preferred_discipline || null,
        medical_conditions: formData.medical_conditions || null,
        allergies: formData.allergies || null,
      });

      if (error) {
        setData(prev => ({
          ...prev,
          saving: false,
          message: { type: 'error', text: error },
        }));
        return;
      }

      setData(prev => ({
        ...prev,
        saving: false,
        message: { type: 'success', text: 'Profile updated successfully!' },
      }));

      // Refresh member data
      loadData();
    } catch (error) {
      setData(prev => ({
        ...prev,
        saving: false,
        message: { type: 'error', text: 'Failed to update profile' },
      }));
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'member': return 'Member';
      case 'coach': return 'Coach';
      case 'admin': return 'Admin';
      case 'super_admin': return 'Super Admin';
      default: return role;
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

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary-900">Profile Settings</h1>
        <p className="mt-2 text-gray-600">Manage your personal information and preferences</p>
      </div>

      {/* Notification */}
      {data.message && (
        <div
          className={`mb-6 p-4 rounded-lg text-sm ${
            data.message.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          {data.message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Summary Card */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl p-6 border border-gray-100 sticky top-24">
            <div className="text-center mb-6">
              <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-primary-100 flex items-center justify-center">
                <span className="text-3xl font-bold text-primary-600">
                  {data.member.full_name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
              <h2 className="text-xl font-bold text-primary-900">{data.member.full_name}</h2>
              <p className="text-sm text-gray-500 mt-1">{data.member.email}</p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Member Since</span>
                <span className="font-medium">{formatDate(data.member.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Role</span>
                <span className="font-medium px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 text-xs">
                  {getRoleLabel(data.member.role)}
                </span>
              </div>
              {data.member.membership_plan && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Membership</span>
                  <span className="font-medium">
                    {data.member.membership_plan.charAt(0).toUpperCase() + data.member.membership_plan.slice(1)}
                  </span>
                </div>
              )}
              {data.member.membership_expires_at && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Expires</span>
                  <span className="font-medium">{formatDate(data.member.membership_expires_at)}</span>
                </div>
              )}
              {data.member.member_number && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Member #</span>
                  <span className="font-medium font-mono">{data.member.member_number}</span>
                </div>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-gray-100">
              <h3 className="font-semibold text-gray-900 mb-3">Quick Stats</h3>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-primary-600">0</p>
                  <p className="text-xs text-gray-500">Horses</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-primary-600">0</p>
                  <p className="text-xs text-gray-500">Bookings</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-primary-600">0</p>
                  <p className="text-xs text-gray-500">Matches</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-primary-600">0</p>
                  <p className="text-xs text-gray-500">Payments</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Form Sections */}
        <div className="lg:col-span-2 space-y-6">
          {/* Personal Information */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-xl font-bold text-primary-900 mb-6">Personal Information</h2>
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <input
                    id="full_name"
                    type="text"
                    value={formData.full_name}
                    onChange={e => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={data.member.email}
                    disabled
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50"
                  />
                  <p className="mt-1 text-xs text-gray-500">Email cannot be changed. Contact support if needed.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="+234 800 000 0000"
                  />
                </div>

                <div>
                  <label htmlFor="date_of_birth" className="block text-sm font-medium text-gray-700 mb-2">
                    Date of Birth
                  </label>
                  <input
                    id="date_of_birth"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={e => setFormData(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="gender" className="block text-sm font-medium text-gray-700 mb-2">
                    Gender
                  </label>
                  <select
                    id="gender"
                    value={formData.gender}
                    onChange={e => setFormData(prev => ({ ...prev, gender: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-2">
                    Address
                  </label>
                  <textarea
                    id="address"
                    value={formData.address}
                    onChange={e => setFormData(prev => ({ ...prev, address: e.target.value }))}
                    rows={3}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                    placeholder="Street address, city, state"
                  />
                </div>
              </div>
            </form>
          </div>

          {/* Emergency Contact */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-xl font-bold text-primary-900 mb-6">Emergency Contact</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label htmlFor="emergency_contact_name" className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input
                  id="emergency_contact_name"
                  type="text"
                  value={formData.emergency_contact_name}
                  onChange={e => setFormData(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="John Smith"
                />
              </div>

              <div>
                <label htmlFor="emergency_contact_phone" className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  id="emergency_contact_phone"
                  type="tel"
                  value={formData.emergency_contact_phone}
                  onChange={e => setFormData(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="+234 800 000 0000"
                />
              </div>

              <div>
                <label htmlFor="emergency_contact_relationship" className="block text-sm font-medium text-gray-700 mb-2">
                  Relationship
                </label>
                <input
                  id="emergency_contact_relationship"
                  type="text"
                  value={formData.emergency_contact_relationship}
                  onChange={e => setFormData(prev => ({ ...prev, emergency_contact_relationship: e.target.value }))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Spouse / Parent / Friend"
                />
              </div>
            </div>
          </div>

          {/* Riding Profile */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-xl font-bold text-primary-900 mb-6">Riding Profile</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="riding_experience" className="block text-sm font-medium text-gray-700 mb-2">
                  Experience Level *
                </label>
                <select
                  id="riding_experience"
                  value={formData.riding_experience}
                  onChange={e => setFormData(prev => ({ ...prev, riding_experience: e.target.value as 'beginner' | 'intermediate' | 'advanced' }))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label htmlFor="preferred_discipline" className="block text-sm font-medium text-gray-700 mb-2">
                  Preferred Discipline
                </label>
                <input
                  id="preferred_discipline"
                  type="text"
                  value={formData.preferred_discipline}
                  onChange={e => setFormData(prev => ({ ...prev, preferred_discipline: e.target.value }))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Polo / Dressage / Show Jumping / Trail Riding"
                />
              </div>
            </div>
          </div>

          {/* Medical Information */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-xl font-bold text-primary-900 mb-6">Medical Information</h2>
            <p className="text-sm text-gray-500 mb-6">
              This information is kept confidential and only used for safety purposes during activities.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="medical_conditions" className="block text-sm font-medium text-gray-700 mb-2">
                  Medical Conditions
                </label>
                <textarea
                  id="medical_conditions"
                  value={formData.medical_conditions}
                  onChange={e => setFormData(prev => ({ ...prev, medical_conditions: e.target.value }))}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  placeholder="Any medical conditions we should be aware of (e.g., asthma, epilepsy, heart conditions)"
                />
              </div>

              <div>
                <label htmlFor="allergies" className="block text-sm font-medium text-gray-700 mb-2">
                  Allergies
                </label>
                <textarea
                  id="allergies"
                  value={formData.allergies}
                  onChange={e => setFormData(prev => ({ ...prev, allergies: e.target.value }))}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  placeholder="Medication allergies, food allergies, insect sting allergies, etc."
                />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <button
              type="submit"
              form="profile-form"
              disabled={data.saving}
              className="w-full bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {data.saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>

          {/* Danger Zone */}
          <div className="bg-white rounded-xl p-6 border border-gray-100 border-red-200">
            <h2 className="text-xl font-bold text-red-900 mb-4">Danger Zone</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
                <div>
                  <p className="font-medium text-red-700">Delete Account</p>
                  <p className="text-sm text-red-500 mt-1">Permanently delete your account and all associated data. This action cannot be undone.</p>
                </div>
                <button className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}