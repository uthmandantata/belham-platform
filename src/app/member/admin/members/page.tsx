'use client';

import { useEffect, useState } from 'react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Member, MemberRole } from '@/lib/supabase/types';

interface MembersPageState {
  members: Member[];
  loading: boolean;
  searchQuery: string;
  roleFilter: string;
  statusFilter: string;
  currentPage: number;
  totalPages: number;
  selectedMembers: string[];
}

const ITEMS_PER_PAGE = 10;

export default function AdminMembersPage() {
  const [state, setState] = useState<MembersPageState>({
    members: [],
    loading: true,
    searchQuery: '',
    roleFilter: '',
    statusFilter: '',
    currentPage: 1,
    totalPages: 1,
    selectedMembers: [],
  });

  useEffect(() => {
    loadData();
  }, [state.currentPage, state.searchQuery, state.roleFilter, state.statusFilter]);

  const loadData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));

      const member = await getCurrentUser();
      if (!member || (member.role !== 'Admin' && member.role !== 'Super-admin')) {
        window.location.href = '/member/dashboard';
        return;
      }

      let query = supabase
        .from('members')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      // Apply filters
      if (state.searchQuery) {
        query = query.or(`full_name.ilike.%${state.searchQuery}%,email.ilike.%${state.searchQuery}%`);
      }
      if (state.roleFilter) {
        query = query.eq('role', state.roleFilter);
      }
      if (state.statusFilter) {
        query = query.eq('is_active', state.statusFilter === 'active');
      }

      // Pagination
      const from = (state.currentPage - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        console.error('Error fetching members:', error);
        return;
      }

      setState(prev => ({
        ...prev,
        members: data || [],
        totalPages: Math.ceil((count || 0) / ITEMS_PER_PAGE),
        loading: false,
        selectedMembers: [],
      }));
    } catch (error) {
      console.error('Error loading members:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const handleToggleSelection = (memberId: string) => {
    setState(prev => ({
      ...prev,
      selectedMembers: prev.selectedMembers.includes(memberId)
        ? prev.selectedMembers.filter(id => id !== memberId)
        : [...prev.selectedMembers, memberId],
    }));
  };

  const handleSelectAll = () => {
    setState(prev => ({
      ...prev,
      selectedMembers: prev.selectedMembers.length === state.members.length
        ? []
        : state.members.map(m => m.id),
    }));
  };

  const handleRoleChange = async (memberId: string, newRole: MemberRole) => {
    const { error } = await supabase
      .from('members')
      .update({ role: newRole, updated_at: new Date().toISOString() })
      .eq('id', memberId);

    if (error) {
      alert('Failed to update role: ' + error.message);
      return;
    }
    loadData();
  };

  const handleStatusChange = async (memberId: string, isActive: boolean) => {
    const { error } = await supabase
      .from('members')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', memberId);

    if (error) {
      alert('Failed to update status: ' + error.message);
      return;
    }
    loadData();
  };

  const handleDelete = async (memberId: string) => {
    if (!confirm('Are you sure you want to delete this member? This action cannot be undone.')) return;

    const { error } = await supabase
      .from('members')
      .delete()
      .eq('id', memberId);

    if (error) {
      alert('Failed to delete member: ' + error.message);
      return;
    }
    loadData();
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getRoleColor = (role: MemberRole) => {
    switch (role) {
      case 'Super-admin':
        return 'bg-purple-100 text-purple-700';
      case 'Admin':
        return 'bg-blue-100 text-blue-700';
      case 'Coach':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const roles: MemberRole[] = ['Member', 'Coach', 'Admin', 'Super-admin'];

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
          <h1 className="text-3xl font-bold text-primary-900">Member Management</h1>
          <p className="mt-2 text-gray-600">Manage all platform members and their roles</p>
        </div>
        <a
          href="/member/admin/members/new"
          className="bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
        >
          Add New Member
        </a>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-6 border border-gray-100 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              type="text"
              placeholder="Search by name or email..."
              value={state.searchQuery}
              onChange={e => setState(prev => ({ ...prev, searchQuery: e.target.value, currentPage: 1 }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select
              value={state.roleFilter}
              onChange={e => setState(prev => ({ ...prev, roleFilter: e.target.value, currentPage: 1 }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Roles</option>
              {roles.map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={state.statusFilter}
              onChange={e => setState(prev => ({ ...prev, statusFilter: e.target.value, currentPage: 1 }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => setState(prev => ({ ...prev, searchQuery: '', roleFilter: '', statusFilter: '', currentPage: 1 }))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {state.members.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={state.selectedMembers.length === state.members.length && state.members.length > 0}
                        onChange={handleSelectAll}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {state.members.map((member) => (
                    <tr key={member.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={state.selectedMembers.includes(member.id)}
                          onChange={() => handleToggleSelection(member.id)}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                            <span className="text-sm font-bold text-primary-600">
                              {member.full_name?.charAt(0).toUpperCase() || 'U'}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{member.full_name}</p>
                            <p className="text-sm text-gray-500">{member.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={member.role}
                          onChange={e => handleRoleChange(member.id, e.target.value as MemberRole)}
                          className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleColor(member.role)} border-0 focus:ring-2 focus:ring-primary-500 bg-opacity-50`}
                        >
                          {roles.map(role => (
                            <option key={role} value={role}>{role}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={member.is_active ? 'active' : 'inactive'}
                          onChange={e => handleStatusChange(member.id, e.target.value === 'active')}
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            member.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                          } border-0 focus:ring-2 focus:ring-primary-500 bg-opacity-50`}
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-gray-500">{formatDate(member.created_at)}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleStatusChange(member.id, !member.is_active)}
                            className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                          >
                            {member.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            onClick={() => handleDelete(member.id)}
                            className="text-red-600 hover:text-red-700 text-sm font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {state.totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Showing {(state.currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(state.currentPage * ITEMS_PER_PAGE, state.members.length)} of {state.totalPages * ITEMS_PER_PAGE} members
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
          </>
        ) : (
          <div className="p-12 text-center">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No members found</h3>
            <p className="text-gray-500 mb-6">Get started by adding your first member</p>
            <a
              href="/member/admin/members/new"
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors"
            >
              Add New Member
            </a>
          </div>
        )}
      </div>
    </div>
  );
}