import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAllUsers, adminUpdateUser } from '../../services/userApi';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  HiOutlineSearch, HiOutlineUser, HiOutlineShieldCheck,
  HiOutlineChevronLeft, HiOutlineChevronRight,
  HiOutlineFilter,
} from 'react-icons/hi';
import type { IUser, UserRole } from '@shared/types';

const ROLE_STYLES: Record<UserRole, string> = {
  customer: 'bg-blue-100 text-blue-700',
  chef: 'bg-orange-100 text-orange-700',
  admin: 'bg-purple-100 text-purple-700',
};

const ROLE_OPTIONS: UserRole[] = ['customer', 'chef', 'admin'];

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pendingRoles, setPendingRoles] = useState<Record<string, UserRole>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page, search, roleFilter],
    queryFn: () => getAllUsers({ page, limit: 15, search: search || undefined, role: roleFilter || undefined }),
  });

  const users: IUser[] = data?.data || [];
  const totalPages: number = data?.pages || 1;
  const total: number = data?.total || 0;

  const updateMutation = useMutation({
    mutationFn: ({ userId, updates }: { userId: string; updates: { role?: string; isActive?: boolean } }) =>
      adminUpdateUser(userId, updates),
    onSuccess: (_data, variables) => {
      toast.success('User updated successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setPendingRoles(prev => {
        const next = { ...prev };
        delete next[variables.userId];
        return next;
      });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update user'),
  });

  const handleRoleChange = (userId: string, role: UserRole) => {
    setPendingRoles(prev => ({ ...prev, [userId]: role }));
  };

  const applyRoleChange = (userId: string) => {
    const role = pendingRoles[userId];
    if (role) updateMutation.mutate({ userId, updates: { role } });
  };

  const toggleActive = (user: IUser) => {
    updateMutation.mutate({ userId: user._id, updates: { isActive: !user.isActive } });
  };

  const handleSearchChange = (e: { target: HTMLInputElement }) => {
    setSearch(e.target.value);
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-dark">User Management</h1>
        <p className="text-gray-500 mt-1">
          Manage platform users — <span className="font-semibold">{total}</span> total users
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            value={search}
            onChange={handleSearchChange}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-white"
            placeholder="Search by name or email..."
          />
        </div>
        <div className="flex items-center gap-2">
          <HiOutlineFilter className="w-4 h-4 text-gray-400" />
          <select
            value={roleFilter}
            onChange={(e: { target: HTMLSelectElement }) => { setRoleFilter(e.target.value); setPage(1); }}
            className="px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-white text-sm font-medium text-gray-600 capitalize"
          >
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r} className="capitalize">{r}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 space-y-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 animate-pulse">
                <div className="w-10 h-10 bg-gray-100 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-100 rounded w-40" />
                  <div className="h-3 bg-gray-100 rounded w-56" />
                </div>
                <div className="h-6 bg-gray-100 rounded w-20" />
                <div className="h-6 bg-gray-100 rounded w-24" />
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <HiOutlineUser className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-dark">No users found</h3>
            <p className="text-gray-500 text-sm mt-1">Try adjusting your search filters.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-gray-100">
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">User</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Joined</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map((user, index) => {
                    const pendingRole = pendingRoles[user._id];
                    const displayRole = pendingRole || user.role;
                    const hasChange = !!pendingRole && pendingRole !== user.role;

                    return (
                      <motion.tr
                        key={user._id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.03 }}
                        className="hover:bg-gray-50/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0 overflow-hidden">
                              {user.profilePicture
                                ? <img src={user.profilePicture} alt={user.name} className="w-full h-full object-cover" />
                                : user.name?.charAt(0)?.toUpperCase()
                              }
                            </div>
                            <div>
                              <p className="font-semibold text-dark text-sm">{user.name}</p>
                              <p className="text-xs text-gray-400">{user.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <select
                              value={displayRole}
                              onChange={(e: { target: HTMLSelectElement }) => handleRoleChange(user._id, e.target.value as UserRole)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border-0 capitalize cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30 ${ROLE_STYLES[displayRole]}`}
                            >
                              {ROLE_OPTIONS.map(r => (
                                <option key={r} value={r} className="bg-white text-dark capitalize">{r}</option>
                              ))}
                            </select>
                            {hasChange && (
                              <button
                                onClick={() => applyRoleChange(user._id)}
                                disabled={updateMutation.isPending}
                                className="text-xs bg-primary text-white px-2.5 py-1.5 rounded-lg font-bold hover:bg-primary/90 transition-colors disabled:opacity-50"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <button
                            onClick={() => toggleActive(user)}
                            disabled={updateMutation.isPending}
                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${user.isActive !== false ? 'bg-green-500' : 'bg-gray-200'}`}
                          >
                            <span className={`inline-block h-5 w-5 rounded-full bg-white shadow ring-0 transition-transform duration-200 ${user.isActive !== false ? 'translate-x-5' : 'translate-x-0'}`} />
                          </button>
                          <span className={`ml-2 text-xs font-semibold ${user.isActive !== false ? 'text-green-600' : 'text-gray-400'}`}>
                            {user.isActive !== false ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-500">
                            {format(new Date(user.createdAt), 'MMM dd, yyyy')}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {user.role === 'chef' && (
                              <span className="flex items-center gap-1 text-xs text-orange-600 font-semibold bg-orange-50 px-2.5 py-1 rounded-lg">
                                <HiOutlineShieldCheck className="w-3.5 h-3.5" />
                                Chef
                              </span>
                            )}
                            {user.phoneVerified && (
                              <span className="text-xs text-green-600 font-semibold bg-green-50 px-2.5 py-1 rounded-lg">
                                Verified
                              </span>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-gray-50">
              {users.map((user, index) => {
                const pendingRole = pendingRoles[user._id];
                const displayRole = pendingRole || user.role;
                const hasChange = !!pendingRole && pendingRole !== user.role;

                return (
                  <motion.div
                    key={user._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.03 }}
                    className="p-4 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-bold text-lg overflow-hidden">
                        {user.profilePicture
                          ? <img src={user.profilePicture} alt={user.name} className="w-full h-full object-cover" />
                          : user.name?.charAt(0)?.toUpperCase()
                        }
                      </div>
                      <div>
                        <p className="font-bold text-dark">{user.name}</p>
                        <p className="text-sm text-gray-400">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <select
                        value={displayRole}
                        onChange={(e: { target: HTMLSelectElement }) => handleRoleChange(user._id, e.target.value as UserRole)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border-0 capitalize cursor-pointer focus:outline-none ${ROLE_STYLES[displayRole]}`}
                      >
                        {ROLE_OPTIONS.map(r => (
                          <option key={r} value={r} className="bg-white text-dark capitalize">{r}</option>
                        ))}
                      </select>
                      {hasChange && (
                        <button
                          onClick={() => applyRoleChange(user._id)}
                          className="text-xs bg-primary text-white px-2.5 py-1.5 rounded-lg font-bold"
                        >
                          Save
                        </button>
                      )}
                      <button
                        onClick={() => toggleActive(user)}
                        className={`text-xs px-3 py-1.5 rounded-lg font-semibold ${user.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                      >
                        {user.isActive !== false ? 'Active' : 'Inactive'}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </>
        )}

        {/* Pagination */}
        {!isLoading && totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Page <span className="font-semibold">{page}</span> of <span className="font-semibold">{totalPages}</span>
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <HiOutlineChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <HiOutlineChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
