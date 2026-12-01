'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser as supabase, getCurrentUser } from '@/lib/supabase-browser';
import { Member, Horse } from '@/lib/supabase/types';

interface HorsesPageData {
  member: Member | null;
  horses: Horse[];
  loading: boolean;
  showAddModal: boolean;
}

export default function MemberHorsesPage() {
  const [data, setData] = useState<HorsesPageData>({
    member: null,
    horses: [],
    loading: true,
    showAddModal: false,
  });

  const [formData, setFormData] = useState({
    name: '',
    breed: '',
    gender: 'Gelding' as 'Stallion' | 'Mare' | 'Gelding',
    age: '',
    height_hands: '',
    color: '',
    marking_description: '',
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

      const { data: horses, error } = await supabase
        .from('horses')
        .select('*')
        .eq('owner_member_id', member.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching horses:', error);
      }

      setData({
        member,
        horses: horses || [],
        loading: false,
        showAddModal: false,
      });
    } catch (error) {
      console.error('Error loading horses:', error);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  const handleAddHorse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data.member) return;

    const { error } = await (supabase
      .from('horses') as any)
      .insert({
        name: formData.name,
        breed: formData.breed,
        gender: formData.gender,
        age: parseInt(formData.age),
        height_hands: parseFloat(formData.height_hands),
        color: formData.color,
        marking_description: formData.marking_description,
        owner_member_id: data.member.id,
        status: 'available',
      });

    if (error) {
      alert(error.message);
      return;
    }

    setData(prev => ({ ...prev, showAddModal: false }));
    setFormData({
      name: '',
      breed: '',
      gender: 'Gelding',
      age: '',
      height_hands: '',
      color: '',
      marking_description: '',
    });
    loadData();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-700';
      case 'in_training': return 'bg-blue-100 text-blue-700';
      case 'competing': return 'bg-purple-100 text-purple-700';
      case 'retired': return 'bg-gray-100 text-gray-700';
      case 'livery': return 'bg-amber-100 text-amber-700';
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

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-primary-900">My Horses</h1>
          <p className="mt-2 text-gray-600">Manage your registered horses</p>
        </div>
        <button
          onClick={() => setData(prev => ({ ...prev, showAddModal: true }))}
          className="bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
        >
          Add Horse
        </button>
      </div>

      {/* Horses Grid */}
      {data.horses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.horses.map((horse, index) => (
            <div
              key={horse.id}
              className="bg-white rounded-xl p-6 hover:shadow-lg transition-shadow border border-gray-100"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-primary-900">{horse.name}</h3>
                  <p className="text-sm text-gray-500">{horse.breed}</p>
                </div>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(horse.status)}`}>
                  {horse.status.replace('_', ' ')}
                </span>
              </div>

              <div className="space-y-2 text-sm text-gray-600 mb-4">
                <div className="flex justify-between">
                  <span>Gender:</span>
                  <span className="font-medium">{horse.gender}</span>
                </div>
                <div className="flex justify-between">
                  <span>Age:</span>
                  <span className="font-medium">{horse.age} years</span>
                </div>
                <div className="flex justify-between">
                  <span>Height:</span>
                  <span className="font-medium">{horse.height_hands} hands</span>
                </div>
                <div className="flex justify-between">
                  <span>Color:</span>
                  <span className="font-medium">{horse.color}</span>
                </div>
                {horse.marking_description && (
                  <div className="flex justify-between">
                    <span>Markings:</span>
                    <span className="font-medium">{horse.marking_description}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-gray-100 flex gap-3">
                <Link
                  href={`/member/horses/${horse.id}`}
                  className="flex-1 text-center text-primary-600 hover:text-primary-700 text-sm font-medium py-2"
                >
                  View Details
                </Link>
                <button className="flex-1 text-center text-gray-600 hover:text-gray-700 text-sm font-medium py-2">
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl p-12 text-center">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No horses registered yet</h3>
          <p className="text-gray-500 mb-6">Add your first horse to start managing your stable</p>
          <button
            onClick={() => setData(prev => ({ ...prev, showAddModal: true }))}
            className="bg-primary-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
          >
            Add Your First Horse
          </button>
        </div>
      )}

      {/* Add Horse Modal */}
      {data.showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary-900">Add New Horse</h2>
              <button
                onClick={() => setData(prev => ({ ...prev, showAddModal: false }))}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddHorse} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Thunder"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Breed *</label>
                <input
                  type="text"
                  value={formData.breed}
                  onChange={e => setFormData(prev => ({ ...prev, breed: e.target.value }))}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Thoroughbred / Argentine Polo Pony"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gender *</label>
                  <select
                    value={formData.gender}
                    onChange={e => setFormData(prev => ({ ...prev, gender: e.target.value as 'Stallion' | 'Mare' | 'Gelding' }))}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="Stallion">Stallion</option>
                    <option value="Mare">Mare</option>
                    <option value="Gelding">Gelding</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Age (years) *</label>
                  <input
                    type="number"
                    value={formData.age}
                    onChange={e => setFormData(prev => ({ ...prev, age: e.target.value }))}
                    required
                    min="1"
                    max="50"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="8"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Height (hands) *</label>
                  <input
                    type="number"
                    value={formData.height_hands}
                    onChange={e => setFormData(prev => ({ ...prev, height_hands: e.target.value }))}
                    required
                    min="10"
                    max="20"
                    step="0.1"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="15.2"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Color *</label>
                  <input
                    type="text"
                    value={formData.color}
                    onChange={e => setFormData(prev => ({ ...prev, color: e.target.value }))}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Bay / Chestnut / Grey"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Markings</label>
                <textarea
                  value={formData.marking_description}
                  onChange={e => setFormData(prev => ({ ...prev, marking_description: e.target.value }))}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  placeholder="White star, four white socks..."
                />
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
                  Add Horse
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}