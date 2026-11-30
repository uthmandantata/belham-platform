'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, Horse, HorseStatus } from '@/lib/supabase/types';

interface CoachHorsesState {
  loading: boolean;
  coach: Member | null;
  horses: Horse[];
  students: Member[];
  showModal: boolean;
  editingHorse: Horse | null;
  formData: {
    name: string;
    breed: string;
    age: string;
    color: string;
    gender: string;
    height: string;
    owner_id: string;
    status: HorseStatus;
    notes: string;
    purchase_price: string;
    purchase_date: string;
  };
  searchQuery: string;
  statusFilter: string;
  currentPage: number;
  totalPages: number;
}

const ITEMS_PER_PAGE = 12;

export default function CoachHorsesPage() {
  const [state, setState] = useState<CoachHorsesState>({
    loading: true,
    coach: null,
    horses: [],
    students: [],
    showModal: false,
    editingHorse: null,
    formData: {
      name: '',
      breed: '',
      age: '',
      color: '',
      gender: '',
      height: '',
      owner_id: '',
      status: 'active',
      notes: '',
      purchase_price: '',
      purchase_date: '',
    },
    searchQuery: '',
    statusFilter: '',
    currentPage: 1,
    totalPages: 1,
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

      const studentsResult = await supabase
        .from('members')
        .select('id, full_name')
        .eq('coach_id', member.id)
        .eq('role', 'Member');

      setState(prev => ({
        ...prev,
        coach: member,
        students: studentsResult.data || [],
      }));

      loadHorses();
    } catch (error) {
      console.error('Error loading initial data:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const loadHorses = async () => {
    const { coach, searchQuery, statusFilter, currentPage } = state;
    if (!coach) return;

    try {
      setState(prev => ({ ...prev, loading: true }));

      let query = supabase
        .from('horses')
        .select(`
          *,
          members!horses_owner_id_fkey(full_name)
        `, { count: 'exact' })
        .eq('coach_id', coach.id)
        .order('name', { ascending: true });

      if (searchQuery) {
        query = query.or(`name.ilike.%${searchQuery}%,breed.ilike.%${searchQuery}%,members.full_name.ilike.%${searchQuery}%`);
      }
      if (statusFilter) {
        query = query.eq('status', statusFilter);
      }

      const from = (currentPage - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        console.error('Error fetching horses:', error);
        return;
      }

      const horsesWithOwner = (data || []).map(h => ({
        ...h,
        owner_name: (h as any).members?.full_name,
      }));

      setState(prev => ({
        ...prev,
        horses: horsesWithOwner,
        totalPages: Math.ceil((count || 0) / ITEMS_PER_PAGE),
        loading: false,
      }));
    } catch (error) {
      console.error('Error loading horses:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const openCreateModal = () => {
    setState(prev => ({
      ...prev,
      showModal: true,
      editingHorse: null,
      formData: {
        name: '',
        breed: '',
        age: '',
        color: '',
        gender: '',
        height: '',
        owner_id: '',
        status: 'active',
        notes: '',
        purchase_price: '',
        purchase_date: '',
      },
    }));
  };

  const openEditModal = (horse: Horse & { owner_name?: string }) => {
    setState(prev => ({
      ...prev,
      showModal: true,
      editingHorse: horse,
      formData: {
        name: horse.name,
        breed: horse.breed || '',
        age: horse.age?.toString() || '',
        color: horse.color || '',
        gender: horse.gender || '',
        height: horse.height?.toString() || '',
        owner_id: horse.owner_id || '',
        status: horse.status,
        notes: horse.notes || '',
        purchase_price: horse.purchase_price?.toString() || '',
        purchase_date: horse.purchase_date || '',
      },
    }));
  };

  const closeModal = () => {
    setState(prev => ({ ...prev, showModal: false, editingHorse: null }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { coach, editingHorse, formData } = state;
    if (!coach) return;

    try {
      const horseData = {
        ...formData,
        age: formData.age ? parseInt(formData.age) : null,
        height: formData.height ? parseFloat(formData.height) : null,
        purchase_price: formData.purchase_price ? parseInt(formData.purchase_price) : null,
        coach_id: coach.id,
        updated_at: new Date().toISOString(),
      };

      if (editingHorse) {
        const { error } = await supabase
          .from('horses')
          .update(horseData)
          .eq('id', editingHorse.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('horses')
          .insert([{ ...horseData, created_at: new Date().toISOString() }]);

        if (error) throw error;
      }

      closeModal();
      loadHorses();
    } catch (error) {
      console.error('Error saving horse:', error);
      alert('Failed to save horse: ' + (error as Error).message);
    }
  };

  const handleDelete = async (horseId: string) => {
    if (!confirm('Are you sure you want to delete this horse?')) return;

    try {
      const { error } = await supabase.from('horses').delete().eq('id', horseId);
      if (error) throw error;
      loadHorses();
    } catch (error) {
      console.error('Error deleting horse:', error);
      alert('Failed to delete horse: ' + (error as Error).message);
    }
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '—';
    return `₦${(amount / 100).toLocaleString()}`;
  };

  const getStatusColor = (status: HorseStatus) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700';
      case 'resting':
        return 'bg-blue-100 text-blue-700';
      case 'retired':
        return 'bg-gray-100 text-gray-700';
      case 'sold':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-gray-100 text-gray-700';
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
          <h1 className="text-3xl font-bold text-secondary-900">Horses</h1>
          <p className="mt-2 text-gray-600">Manage horses under your supervision</p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2 bg-secondary-600 text-white rounded-lg hover:bg-secondary-700 transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          Add Horse
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-6 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search by name, breed, or owner..."
            value={state.searchQuery}
            onChange={e => setState(prev => ({ ...prev, searchQuery: e.target.value, currentPage: 1 }))}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
          />
        </div>
        <div className="w-full sm:w-48">
          <select
            value={state.statusFilter}
            onChange={e => setState(prev => ({ ...prev, statusFilter: e.target.value, currentPage: 1 }))}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="resting">Resting</option>
            <option value="retired">Retired</option>
            <option value="sold">Sold</option>
          </select>
        </div>
        {state.searchQuery || state.statusFilter ? (
          <button
            onClick={() => setState(prev => ({ ...prev, searchQuery: '', statusFilter: '', currentPage: 1 }))}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Clear Filters
          </button>
        ) : null}
      </div>

      {/* Horses Grid */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {state.horses.length > 0 ? (
          <div className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {state.horses.map((horse) => (
                <div key={horse.id} className="border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="aspect-square bg-gray-100 relative overflow-hidden">
                    {horse.image_url ? (
                      <img
                        src={horse.image_url}
                        alt={horse.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                      </div>
                    )}
                    <div className="absolute top-2 right-2">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(horse.status)}`}>
                        {horse.status}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-gray-900 text-lg">{horse.name}</h3>
                    <div className="mt-2 space-y-1 text-sm text-gray-600">
                      <p>{horse.breed || 'Breed not specified'}</p>
                      <p className="flex items-center gap-1">
                        <span>{horse.age ? `${horse.age} years old` : 'Age not specified'}</span>
                        {horse.color && <span>• {horse.color}</span>}
                        {horse.gender && <span>• {horse.gender}</span>}
                      </p>
                      <p className="flex items-center gap-1">
                        {horse.height && <span>{horse.height} hh</span>}
                        {horse.height && horse.owner_name && <span>•</span>}
                        {horse.owner_name && <span>Owner: {horse.owner_name}</span>}
                      </p>
                    </div>
                    {horse.notes && (
                      <p className="mt-3 text-xs text-gray-500 line-clamp-2">{horse.notes}</p>
                    )}
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-sm font-medium text-secondary-600">{formatCurrency(horse.purchase_price)}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(horse)}
                          className="text-sm text-secondary-600 hover:text-secondary-700 font-medium"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(horse.id)}
                          className="text-sm text-red-600 hover:text-red-700 font-medium"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-12 text-center">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No horses found</h3>
            <p className="text-gray-500 mb-4">Add your first horse to get started</p>
            <button onClick={openCreateModal} className="px-4 py-2 bg-secondary-600 text-white rounded-lg hover:bg-secondary-700">
              Add Horse
            </button>
          </div>
        )}

        {/* Pagination */}
        {state.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {(state.currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(state.currentPage * ITEMS_PER_PAGE, state.horses.length)} of {state.totalPages * ITEMS_PER_PAGE} horses
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setState(prev => ({ ...prev, currentPage: prev.currentPage - 1 }))}
                disabled={state.currentPage === 1}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              <span className="px-4 py-2 text-sm text-gray-700">
                Page {state.currentPage} of {state.totalPages}
              </span>
              <button
                onClick={() => setState(prev => ({ ...prev, currentPage: prev.currentPage + 1 }))}
                disabled={state.currentPage === state.totalPages}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {state.showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50" onClick={closeModal} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-xl font-bold text-secondary-900">
                  {state.editingHorse ? 'Edit Horse' : 'Add New Horse'}
                </h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                    <input
                      type="text"
                      value={state.formData.name}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, name: e.target.value } }))}
                      placeholder="e.g., Thunder, Bella, Storm"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Breed</label>
                    <input
                      type="text"
                      value={state.formData.breed}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, breed: e.target.value } }))}
                      placeholder="e.g., Thoroughbred, Warmblood, Quarter Horse"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
                    <input
                      type="number"
                      value={state.formData.age}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, age: e.target.value } }))}
                      placeholder="Years"
                      min="0"
                      max="50"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                    <input
                      type="text"
                      value={state.formData.color}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, color: e.target.value } }))}
                      placeholder="e.g., Bay, Chestnut, Grey"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                    <select
                      value={state.formData.gender}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, gender: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    >
                      <option value="">Select</option>
                      <option value="mare">Mare</option>
                      <option value="gelding">Gelding</option>
                      <option value="stallion">Stallion</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Height (hh)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={state.formData.height}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, height: e.target.value } }))}
                      placeholder="15.2"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Owner</label>
                  <select
                    value={state.formData.owner_id}
                    onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, owner_id: e.target.value } }))}
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                  >
                    <option value="">Select owner (optional)</option>
                    {state.students.map(s => (
                      <option key={s.id} value={s.id}>{s.full_name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <select
                      value={state.formData.status}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, status: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    >
                      <option value="active">Active</option>
                      <option value="resting">Resting</option>
                      <option value="retired">Retired</option>
                      <option value="sold">Sold</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Date</label>
                    <input
                      type="date"
                      value={state.formData.purchase_date}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, purchase_date: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Price (₦)</label>
                    <input
                      type="number"
                      value={state.formData.purchase_price}
                      onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, purchase_price: e.target.value } }))}
                      placeholder="Amount in Naira"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea
                    value={state.formData.notes}
                    onChange={e => setState(prev => ({ ...prev, formData: { ...prev.formData, notes: e.target.value } }))}
                    rows={3}
                    placeholder="Medical history, training notes, temperament, special care instructions..."
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                  />
                </div>

                <div className="flex justify-end gap-4 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-secondary-600 text-white rounded-lg hover:bg-secondary-700"
                  >
                    {state.editingHorse ? 'Update Horse' : 'Add Horse'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}