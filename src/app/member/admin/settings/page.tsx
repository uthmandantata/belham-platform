'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, MemberRole } from '@/lib/supabase/types';

interface SettingsPageState {
  loading: boolean;
  activeTab: 'general' | 'membership' | 'payments' | 'notifications' | 'appearance' | 'integrations';
  settings: {
    // General
    club_name: string;
    club_address: string;
    club_phone: string;
    club_email: string;
    timezone: string;
    currency: string;
    // Membership
    membership_approval_required: boolean;
    auto_activate_members: boolean;
    membership_renewal_reminder_days: number;
    // Payments
    paystack_public_key: string;
    paystack_secret_key: string;
    paystack_webhook_url: string;
    payment_confirmation_required: boolean;
    // Notifications
    email_notifications_enabled: boolean;
    sms_notifications_enabled: boolean;
    booking_confirmation_email: boolean;
    payment_receipt_email: boolean;
    event_reminder_email: boolean;
    // Appearance
    primary_color: string;
    secondary_color: string;
    logo_url: string;
    favicon_url: string;
    // Integrations
    whatsapp_enabled: boolean;
    whatsapp_api_key: string;
    google_calendar_enabled: boolean;
    slack_webhook_url: string;
  };
  saving: boolean;
  saveSuccess: boolean;
}

const DEFAULT_SETTINGS = {
  club_name: 'Belham Equestrian Centre',
  club_address: 'Karsana, Abuja, Nigeria',
  club_phone: '+234 800 123 4567',
  club_email: 'info@belhamequestrian.com',
  timezone: 'Africa/Lagos',
  currency: 'NGN',
  membership_approval_required: true,
  auto_activate_members: false,
  membership_renewal_reminder_days: 30,
  paystack_public_key: '',
  paystack_secret_key: '',
  paystack_webhook_url: '',
  payment_confirmation_required: true,
  email_notifications_enabled: true,
  sms_notifications_enabled: false,
  booking_confirmation_email: true,
  payment_receipt_email: true,
  event_reminder_email: true,
  primary_color: '#22c55e',
  secondary_color: '#a855f7',
  logo_url: '',
  favicon_url: '',
  whatsapp_enabled: false,
  whatsapp_api_key: '',
  google_calendar_enabled: false,
  slack_webhook_url: '',
};

const TABS = [
  { id: 'general', label: 'General', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z' },
  { id: 'membership', label: 'Membership', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
  { id: 'payments', label: 'Payments', icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' },
  { id: 'notifications', label: 'Notifications', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
  { id: 'appearance', label: 'Appearance', icon: 'M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2V5a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17a4 4 0 01-4-4v-2' },
  { id: 'integrations', label: 'Integrations', icon: 'M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1' },
];

export default function AdminSettingsPage() {
  const [state, setState] = useState<SettingsPageState>({
    loading: true,
    activeTab: 'general',
    settings: DEFAULT_SETTINGS,
    saving: false,
    saveSuccess: false,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));

      const member = await getCurrentUser();
      if (!member || (member.role !== 'Admin' && member.role !== 'Super-admin')) {
        window.location.href = '/member/dashboard';
        return;
      }

      // In a real app, fetch from a settings table
      // For now, use localStorage or defaults
      const saved = localStorage.getItem('admin_settings');
      if (saved) {
        setState(prev => ({ ...prev, settings: { ...DEFAULT_SETTINGS, ...JSON.parse(saved) }, loading: false }));
      } else {
        setState(prev => ({ ...prev, loading: false }));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const handleSave = async () => {
    setState(prev => ({ ...prev, saving: true, saveSuccess: false }));

    try {
      // Save to localStorage (in production, save to Supabase settings table)
      localStorage.setItem('admin_settings', JSON.stringify(state.settings));

      // Also try to save to Supabase if settings table exists
      const { error } = await supabase
        .from('platform_settings')
        .upsert({
          id: 'main',
          settings: state.settings,
          updated_by: (await getCurrentUser())?.id,
          updated_at: new Date().toISOString(),
        });

      if (error && error.code !== '42P01') { // Ignore "table doesn't exist" error
        console.error('Error saving to Supabase:', error);
      }

      setState(prev => ({ ...prev, saving: false, saveSuccess: true }));
      setTimeout(() => setState(prev => ({ ...prev, saveSuccess: false })), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setState(prev => ({ ...prev, saving: false }));
      alert('Failed to save settings');
    }
  };

  const handleChange = (key: string, value: any) => {
    setState(prev => ({
      ...prev,
      settings: { ...prev.settings, [key]: value },
    }));
  };

  const renderTabContent = () => {
    const { settings } = state;

    switch (state.activeTab) {
      case 'general':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-primary-900">Club Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Club Name</label>
                <input
                  type="text"
                  value={settings.club_name}
                  onChange={e => handleChange('club_name', e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={settings.club_email}
                  onChange={e => handleChange('club_email', e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={settings.club_phone}
                  onChange={e => handleChange('club_phone', e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <textarea
                  value={settings.club_address}
                  onChange={e => handleChange('club_address', e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-primary-900 mb-4">Regional Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
                  <select
                    value={settings.timezone}
                    onChange={e => handleChange('timezone', e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="Africa/Lagos">Africa/Lagos (WAT)</option>
                    <option value="UTC">UTC</option>
                    <option value="Europe/London">Europe/London</option>
                    <option value="America/New_York">America/New_York</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                  <select
                    value={settings.currency}
                    onChange={e => handleChange('currency', e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="NGN">NGN - Nigerian Naira (₦)</option>
                    <option value="USD">USD - US Dollar ($)</option>
                    <option value="EUR">EUR - Euro (€)</option>
                    <option value="GBP">GBP - British Pound (£)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        );

      case 'membership':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-primary-900">Membership Configuration</h3>

            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-medium text-gray-900 mb-4">Approval & Activation</h4>
              <div className="space-y-4">
                <label className="flex items-center gap-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.membership_approval_required}
                    onChange={e => handleChange('membership_approval_required', e.target.checked)}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Require admin approval for new members</p>
                    <p className="text-sm text-gray-500">New signups will be pending until approved by an admin</p>
                  </div>
                </label>
                <label className="flex items-center gap-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.auto_activate_members}
                    onChange={e => handleChange('auto_activate_members', e.target.checked)}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Auto-activate members after payment</p>
                    <p className="text-sm text-gray-500">Automatically activate membership upon successful payment confirmation</p>
                  </div>
                </label>
              </div>
            </div>

            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-medium text-gray-900 mb-4">Renewal Settings</h4>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Renewal Reminder (days before expiry)</label>
                <input
                  type="number"
                  value={settings.membership_renewal_reminder_days}
                  onChange={e => handleChange('membership_renewal_reminder_days', parseInt(e.target.value) || 0)}
                  min="1"
                  max="90"
                  className="w-full md:w-48 px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
                <p className="text-sm text-gray-500 mt-1">Send reminder emails this many days before membership expires</p>
              </div>
            </div>

            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-medium text-gray-900 mb-4">Membership Plans</h4>
              <p className="text-gray-600 mb-4">Manage membership plans in the <a href="/member/admin/members" className="text-primary-600 hover:underline">Members</a> section or via the database directly.</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { name: 'Playing Member', price: 500000, period: 'year' },
                  { name: 'Associate Member', price: 200000, period: 'year' },
                  { name: 'Student Member', price: 100000, period: 'year' },
                ].map(plan => (
                  <div key={plan.name} className="bg-white p-4 rounded-lg border border-gray-200">
                    <p className="font-semibold text-gray-900">{plan.name}</p>
                    <p className="text-2xl font-bold text-primary-600 mt-1">₦{plan.price.toLocaleString()}</p>
                    <p className="text-sm text-gray-500">/{plan.period}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'payments':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-primary-900">Paystack Configuration</h3>
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg mb-6">
              <p className="text-sm text-amber-800">
                <strong>Important:</strong> Never commit secret keys to version control. Use environment variables in production.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Public Key</label>
                <input
                  type="text"
                  value={settings.paystack_public_key}
                  onChange={e => handleChange('paystack_public_key', e.target.value)}
                  placeholder="pk_test_xxxxxxxxxxxx"
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Secret Key</label>
                <input
                  type="password"
                  value={settings.paystack_secret_key}
                  onChange={e => handleChange('paystack_secret_key', e.target.value)}
                  placeholder="sk_test_xxxxxxxxxxxx"
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Webhook URL</label>
                <input
                  type="url"
                  value={settings.paystack_webhook_url}
                  onChange={e => handleChange('paystack_webhook_url', e.target.value)}
                  placeholder="https://yourdomain.com/api/webhooks/paystack"
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
                />
                <p className="text-sm text-gray-500 mt-1">Configure this in your Paystack dashboard to receive payment notifications</p>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-primary-900 mb-4">Payment Processing</h3>
              <label className="flex items-center gap-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.payment_confirmation_required}
                  onChange={e => handleChange('payment_confirmation_required', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <div>
                  <p className="font-medium text-gray-900">Require admin confirmation for payments</p>
                  <p className="text-sm text-gray-500">Payments will be pending until manually verified by an admin</p>
                </div>
              </label>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-primary-900 mb-4">Supported Payment Methods</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { id: 'card', label: 'Card Payments', enabled: true },
                  { id: 'bank', label: 'Bank Transfer', enabled: true },
                  { id: 'ussd', label: 'USSD', enabled: true },
                  { id: 'installment', label: 'Installment Plans', enabled: true },
                ].map(method => (
                  <label key={method.id} className="flex items-center gap-2 cursor-pointer p-3 bg-gray-50 rounded-lg">
                    <input
                      type="checkbox"
                      checked={method.enabled}
                      disabled
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                    />
                    <span className="text-sm font-medium text-gray-700">{method.label}</span>
                  </label>
                ))}
              </div>
              <p className="text-sm text-gray-500 mt-3">Payment methods are configured in your Paystack dashboard</p>
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-primary-900">Notification Channels</h3>
            <div className="bg-gray-50 p-6 rounded-xl">
              <div className="space-y-4">
                <label className="flex items-center gap-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.email_notifications_enabled}
                    onChange={e => handleChange('email_notifications_enabled', e.target.checked)}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Enable Email Notifications</p>
                    <p className="text-sm text-gray-500">Send transactional and marketing emails via SendGrid/Resend</p>
                  </div>
                </label>
                <label className="flex items-center gap-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.sms_notifications_enabled}
                    onChange={e => handleChange('sms_notifications_enabled', e.target.checked)}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Enable SMS Notifications</p>
                    <p className="text-sm text-gray-500">Send SMS via Termii/Twilio (Nigeria)</p>
                  </div>
                </label>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-primary-900 mb-4">Email Templates</h3>
              <div className="space-y-3">
                {[
                  { key: 'booking_confirmation_email', label: 'Booking Confirmation', desc: 'Sent when a member books a session' },
                  { key: 'payment_receipt_email', label: 'Payment Receipt', desc: 'Sent after successful payment' },
                  { key: 'event_reminder_email', label: 'Event Reminder', desc: 'Sent 24h before events' },
                ].map(tmpl => (
                  <label key={tmpl.key} className="flex items-center gap-4 cursor-pointer p-4 bg-gray-50 rounded-lg">
                    <input
                      type="checkbox"
                      checked={Boolean(settings[tmpl.key as keyof typeof settings])}
                      onChange={e => handleChange(tmpl.key, e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <div>
                      <p className="font-medium text-gray-900">{tmpl.label}</p>
                      <p className="text-sm text-gray-500">{tmpl.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>
        );

      case 'appearance':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-primary-900">Brand Colors</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Primary Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={settings.primary_color}
                    onChange={e => handleChange('primary_color', e.target.value)}
                    className="w-12 h-12 rounded-lg border border-gray-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={settings.primary_color}
                    onChange={e => handleChange('primary_color', e.target.value)}
                    className="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-1">Used for buttons, links, and primary actions</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Secondary Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={settings.secondary_color}
                    onChange={e => handleChange('secondary_color', e.target.value)}
                    className="w-12 h-12 rounded-lg border border-gray-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={settings.secondary_color}
                    onChange={e => handleChange('secondary_color', e.target.value)}
                    className="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-1">Used for accents and secondary elements</p>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-primary-900 mb-4">Brand Assets</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Logo URL</label>
                  <input
                    type="url"
                    value={settings.logo_url}
                    onChange={e => handleChange('logo_url', e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                  <p className="text-sm text-gray-500 mt-1">Recommended: 200x200px, PNG/SVG with transparent background</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Favicon URL</label>
                  <input
                    type="url"
                    value={settings.favicon_url}
                    onChange={e => handleChange('favicon_url', e.target.value)}
                    placeholder="https://example.com/favicon.ico"
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                  <p className="text-sm text-gray-500 mt-1">Recommended: 32x32px, ICO or PNG format</p>
                </div>
              </div>

              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <p className="font-medium text-gray-900 mb-2">Preview</p>
                <div className="flex items-center gap-4">
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: settings.primary_color }}
                  >
                    <span className="text-white font-bold">B</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900" style={{ color: settings.primary_color }}>Belham Equestrian Centre</p>
                    <p className="text-sm" style={{ color: settings.secondary_color }}>Premium Polo & Equestrian Club</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'integrations':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-primary-900">Third-Party Integrations</h3>

            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-medium text-gray-900 mb-4">WhatsApp Business API</h4>
              <label className="flex items-center gap-4 cursor-pointer mb-4">
                <input
                  type="checkbox"
                  checked={settings.whatsapp_enabled}
                  onChange={e => handleChange('whatsapp_enabled', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <div>
                  <p className="font-medium text-gray-900">Enable WhatsApp Notifications</p>
                  <p className="text-sm text-gray-500">Send booking confirmations and reminders via WhatsApp</p>
                </div>
              </label>
              {settings.whatsapp_enabled && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp API Key</label>
                  <input
                    type="password"
                    value={settings.whatsapp_api_key}
                    onChange={e => handleChange('whatsapp_api_key', e.target.value)}
                    placeholder="WhatsApp Business API token"
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
                  />
                </div>
              )}
            </div>

            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-medium text-gray-900 mb-4">Google Calendar</h4>
              <label className="flex items-center gap-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.google_calendar_enabled}
                  onChange={e => handleChange('google_calendar_enabled', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <div>
                  <p className="font-medium text-gray-900">Enable Google Calendar Sync</p>
                  <p className="text-sm text-gray-500">Sync events and bookings to Google Calendar</p>
                </div>
              </label>
            </div>

            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-medium text-gray-900 mb-4">Slack Notifications</h4>
              <label className="block text-sm font-medium text-gray-700 mb-1">Slack Webhook URL</label>
              <input
                type="url"
                value={settings.slack_webhook_url}
                onChange={e => handleChange('slack_webhook_url', e.target.value)}
                placeholder="https://hooks.slack.com/services/..."
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
              />
              <p className="text-sm text-gray-500 mt-1">Send admin alerts (new bookings, payments, etc.) to a Slack channel</p>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-primary-900 mb-4">Environment Variables</h3>
              <p className="text-gray-600 mb-4">For production, configure these as environment variables in Vercel/your hosting platform:</p>
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm overflow-x-auto">
                {`NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
PAYSTACK_PUBLIC_KEY=pk_live_xxx
PAYSTACK_SECRET_KEY=sk_live_xxx
PAYSTACK_WEBHOOK_SECRET=whsec_xxx
SENDGRID_API_KEY=SG.xxx
TERMII_API_KEY=TL_xxx
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...`}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (state.loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-primary-900">Settings</h1>
          <p className="mt-2 text-gray-600">Configure platform settings and integrations</p>
        </div>
        <button
          onClick={handleSave}
          disabled={state.saving}
          className="bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {state.saving ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
              Saving...
            </>
          ) : state.saveSuccess ? (
            <>
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>
              Saved!
            </>
          ) : (
            'Save Changes'
          )}
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden mb-6">
        <nav className="flex overflow-x-auto" aria-label="Settings tabs">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setState(prev => ({ ...prev, activeTab: tab.id as any }))}
              className={`flex items-center gap-2 px-6 py-4 border-b-2 text-sm font-medium transition-colors whitespace-nowrap ${
                state.activeTab === tab.id
                  ? 'border-primary-600 text-primary-600 bg-primary-50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
              </svg>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-xl border border-gray-100 p-6 md:p-8">
        {renderTabContent()}
      </div>
    </div>
  );
}