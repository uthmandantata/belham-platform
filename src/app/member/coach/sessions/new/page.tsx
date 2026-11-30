'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, Horse } from '@/lib/supabase/types';
import { useRouter } from 'next/navigation';

interface NewSessionState {
  loading: boolean;
  coach: Member | null;
  students: Member[];
  horses: Horse[];
  formData: {
    title: string;
    member_id: string;
    horse_id: string;
    date: string;
    start_time: string;
    end_time: string;
    notes: string;
  };
  submitting: boolean;
}

export default function NewSessionPage() {
  const router = useRouter();
  const [state, setState] = useState<NewSessionState>({
    loading: true,
    coach: null,
    students: [],
    horses: [],
    formData: {
      title: '',
      member_id: '',
      horse_id: '',
      date: new Date().toISOString().split('T')[0],
      start_time: '09:00',
      end_time: '10:00',
      notes: '',
    },
    submitting: false,
  });

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));

      const member = await getCurrentUser();
      if (!member || member.role !== 'Coach') {
        router.push('/member/dashboard');
        return;
      }

      const [studentsResult, horsesResult] = await Promise.all([
        supabase.from('members').select('id, full_name').eq('coach_id', member.id).eq('role', 'Member'),
        supabase.from('horses').select('id, name').eq('coach_id', member.id).eq('status', 'active'),
      ]);

      setState(prev => ({
        ...prev,
        coach: member,
        students: studentsResult.data || [],
        horses: horsesResult.data || [],
        loading: false,
      }));
    } catch (error) {
      console.error('Error loading initial data:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { coach, formData } = state;
    if (!coach) return;

    setState(prev => ({ ...prev, submitting: true }));

    try {
      const sessionData = {
        ...formData,
        coach_id: coach.id,
        status: 'scheduled' as const,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('sessions')
        .insert([sessionData]);

      if (error) throw error;

      router.push('/member/coach/sessions');
      router.refresh();
    } catch (error) {
      console.error('Error creating session:', error);
      alert('Failed to create session: ' + (error as Error).message);
      setState(prev => ({ ...prev, submitting: false }));
    }
  };

  const handleChange = (field: string, value: string) => {
    setState(prev => ({
      ...prev,
      formData: { ...prev.formData, [field]: value },
    }));
  };

  if (state.loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-secondary-900">Schedule New Session</h1>
        <p className="mt-2 text-gray-600">Book a training session for one of your students</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Session Title *</label>
          <input
            type="text"
            value={state.formData.title}
            onChange={e => handleChange('title', e.target.value)}
            placeholder="e.g., Jumping Lesson, Flatwork, Dressage"
            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Student *</label>
            <select
              value={state.formData.member_id}
              onChange={e => handleChange('member_id', e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
              required
            >
              <option value="">Select student</option>
              {state.students.map(s => (
                <option key={s.id} value={s.id}>{s.full_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Horse</label>
            <select
              value={state.formData.horse_id}
              onChange={e => handleChange('horse_id', e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
            >
              <option value="">No horse assigned</option>
              {state.horses.map(h => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
          <input
            type="date"
            value={state.formData.date}
            onChange={e => handleChange('date', e.target.value)}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Time *</label>
            <input
              type="time"
              value={state.formData.start_time}
              onChange={e => handleChange('start_time', e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Time *</label>
            <input
              type="time"
              value={state.formData.end_time}
              onChange={e => handleChange('end_time', e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
          <textarea
            value={state.formData.notes}
            onChange={e => handleChange('notes', e.target.value)}
            rows={4}
            placeholder="Session objectives, focus areas, equipment needed, special instructions..."
            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
          />
        </div>

        <div className="flex justify-end gap-4 pt-4 border-t border-gray-100">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={state.submitting}
            className="px-4 py-2 bg-secondary-600 text-white rounded-lg hover:bg-secondary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {state.submitting ? 'Creating...' : 'Create Session'}
          </button>
        </div>
      </form>
    </div>
  );
}