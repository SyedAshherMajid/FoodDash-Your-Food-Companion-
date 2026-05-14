import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { format } from 'date-fns';
import api from '../../services/api';
import {
  HiOutlineUsers, HiOutlineOfficeBuilding, HiOutlineCurrencyDollar,
  HiOutlineShoppingBag, HiOutlineTrendingUp, HiOutlineCheckCircle,
  HiOutlineXCircle, HiOutlineClock, HiArrowRight, HiOutlineChartBar,
} from 'react-icons/hi';
import { Link } from 'react-router-dom';

const ROLE_COLOR: Record<string, string> = {
  customer: 'bg-blue-500', chef: 'bg-orange-500', admin: 'bg-purple-500',
};

export default function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const [txFilter, setTxFilter] = useState<'pending' | 'all'>('pending');

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/users/admin/stats').then(r => r.data.data),
  });

  const { data: txData } = useQuery({
    queryKey: ['admin-transactions', txFilter],
    queryFn: () => api.get(`/transactions${txFilter === 'pending' ? '?status=pending&type=debit' : ''}`).then(r => r.data.data),
  });

  const { data: recentUsersData } = useQuery({
    queryKey: ['admin-users', 1, '', ''],
    queryFn: () => api.get('/users?limit=5').then(r => r.data.data),
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.put(`/transactions/${id}/approve`, { status }),
    onSuccess: (_, vars) => {
      toast.success(vars.status === 'completed' ? 'Withdrawal approved!' : 'Withdrawal rejected');
      queryClient.invalidateQueries({ queryKey: ['admin-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: () => toast.error('Action failed'),
  });

  const s = statsData;
  const stats = s ? [
    {
      label: 'Total Revenue', value: `$${s.totalRevenue?.toFixed(0) || 0}`,
      sub: `$${s.monthRevenue?.toFixed(0) || 0} this month`,
      icon: HiOutlineCurrencyDollar, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100',
    },
    {
      label: 'Total Orders', value: s.totalOrders || 0,
      sub: `${s.monthOrders || 0} this month`,
      icon: HiOutlineShoppingBag, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100',
    },
    {
      label: 'Total Users', value: s.totalUsers || 0,
      sub: `${s.usersByRole?.find((r: any) => r._id === 'chef')?.count || 0} chefs`,
      icon: HiOutlineUsers, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100',
    },
    {
      label: 'Restaurants', value: s.totalRestaurants || 0,
      sub: `${s.pendingWithdrawals || 0} pending withdrawals`,
      icon: HiOutlineOfficeBuilding, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100',
    },
  ] : [];

  const monthly = s?.monthlyRevenue || [];
  const maxRev = Math.max(...monthly.map((m: any) => m.revenue), 1);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-dark">Admin Dashboard</h1>
          <p className="text-gray-500 mt-1">Platform overview — {format(new Date(), 'MMMM d, yyyy')}</p>
        </div>
        <Link to="/admin/users"
          className="flex items-center gap-2 bg-dark text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-black transition-colors">
          Manage Users <HiArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Stats grid */}
      {statsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-gray-100 animate-pulse h-28" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className={`bg-white rounded-2xl p-5 border ${stat.border} shadow-sm`}>
              <div className="flex items-center justify-between mb-3">
                <div className={`${stat.bg} ${stat.color} p-2.5 rounded-xl`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <HiOutlineTrendingUp className="w-4 h-4 text-green-400" />
              </div>
              <p className="text-2xl font-black text-dark">{stat.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
              <p className="text-xs text-green-500 font-semibold mt-1">{stat.sub}</p>
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Revenue chart */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-dark">Revenue Overview</h2>
              <p className="text-xs text-gray-400">Last 6 months</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-primary inline-block" /> Revenue</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-blue-200 inline-block" /> Orders</span>
            </div>
          </div>
          <div className="flex items-end gap-2 h-36">
            {monthly.map((m: any, i: number) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-dark">${m.revenue > 999 ? (m.revenue / 1000).toFixed(1) + 'k' : m.revenue.toFixed(0)}</span>
                <div className="w-full relative rounded-t-lg bg-gray-100" style={{ height: 88 }}>
                  <motion.div
                    initial={{ height: 0 }} animate={{ height: `${(m.revenue / maxRev) * 100}%` }}
                    transition={{ delay: i * 0.08, duration: 0.5 }}
                    className="absolute bottom-0 w-full rounded-t-lg bg-gradient-to-t from-primary to-orange-300"
                  />
                  <div className="absolute bottom-0 w-full flex items-end justify-center pb-1">
                    <span className="text-[9px] text-white/80 font-bold">{m.orders}</span>
                  </div>
                </div>
                <span className="text-xs text-gray-400">{m.month}</span>
              </div>
            ))}
          </div>
        </div>

        {/* User role breakdown */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-dark mb-5">User Breakdown</h2>
          <div className="space-y-4">
            {(s?.usersByRole || []).map((r: any) => {
              const pct = s?.totalUsers ? Math.round((r.count / s.totalUsers) * 100) : 0;
              return (
                <div key={r._id}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-semibold capitalize text-dark">{r._id}s</span>
                    <span className="text-gray-400 font-medium">{r.count} ({pct}%)</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6 }}
                      className={`h-full rounded-full ${ROLE_COLOR[r._id] || 'bg-gray-400'}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-5 border-t border-gray-100">
            <h3 className="text-sm font-bold text-dark mb-3">Recent Users</h3>
            <div className="space-y-2.5">
              {(recentUsersData || []).slice(0, 4).map((u: any) => (
                <div key={u._id} className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <HiOutlineUsers className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-dark truncate">{u.name}</p>
                    <p className="text-xs text-gray-400 capitalize">{u.role}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${u.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                    {u.isActive !== false ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Withdrawal requests */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-dark">Withdrawal Requests</h2>
            <p className="text-xs text-gray-400">Chef payout management</p>
          </div>
          <div className="flex gap-2">
            {(['pending', 'all'] as const).map((f) => (
              <button key={f} onClick={() => setTxFilter(f)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition-colors ${
                  txFilter === f ? 'bg-dark text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}>
                {f === 'pending' ? `Pending${s?.pendingWithdrawals ? ` (${s.pendingWithdrawals})` : ''}` : 'All'}
              </button>
            ))}
          </div>
        </div>

        {!txData || txData.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <HiOutlineCheckCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-semibold">No {txFilter === 'pending' ? 'pending' : ''} withdrawal requests</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs text-gray-400 uppercase tracking-wider">
                  <th className="pb-3 font-semibold">Chef</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Bank Account</th>
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {txData.map((tx: any) => (
                  <motion.tr key={tx._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                    <td className="py-4">
                      <div>
                        <p className="font-bold text-dark">{tx.chef?.name || 'Unknown'}</p>
                        <p className="text-xs text-gray-400">{tx.chef?.email}</p>
                      </div>
                    </td>
                    <td className="py-4">
                      <span className="font-black text-dark text-base">${tx.amount?.toFixed(2)}</span>
                    </td>
                    <td className="py-4 text-gray-500 font-mono text-sm">{tx.bankAccount || '–'}</td>
                    <td className="py-4 text-gray-400 text-xs">
                      {format(new Date(tx.createdAt), 'MMM d, yyyy')}
                    </td>
                    <td className="py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        tx.status === 'completed' ? 'bg-green-100 text-green-700'
                          : tx.status === 'failed' ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-4">
                      {tx.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => approveMutation.mutate({ id: tx._id, status: 'completed' })}
                            disabled={approveMutation.isPending}
                            className="flex items-center gap-1 px-3 py-1.5 bg-green-500 text-white rounded-lg text-xs font-bold hover:bg-green-600 transition-colors disabled:opacity-50"
                          >
                            <HiOutlineCheckCircle className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => approveMutation.mutate({ id: tx._id, status: 'failed' })}
                            disabled={approveMutation.isPending}
                            className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs font-bold hover:bg-red-200 transition-colors disabled:opacity-50"
                          >
                            <HiOutlineXCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { to: '/admin/users', icon: HiOutlineUsers, label: 'Manage Users', color: 'from-purple-500 to-purple-700' },
          { to: '/restaurants', icon: HiOutlineOfficeBuilding, label: 'View Restaurants', color: 'from-orange-400 to-primary' },
          { to: '/admin/users?role=chef', icon: HiOutlineChartBar, label: 'Chef Accounts', color: 'from-blue-400 to-blue-600' },
          { to: '/admin/users?role=customer', icon: HiOutlineClock, label: 'Customer Accounts', color: 'from-green-400 to-green-600' },
        ].map((l) => (
          <Link key={l.to} to={l.to}
            className={`bg-gradient-to-br ${l.color} rounded-2xl p-5 text-white hover:opacity-90 transition-opacity group`}>
            <l.icon className="w-6 h-6 mb-3 opacity-80" />
            <p className="font-bold text-sm">{l.label}</p>
            <HiArrowRight className="w-4 h-4 mt-2 group-hover:translate-x-1 transition-transform" />
          </Link>
        ))}
      </div>
    </div>
  );
}
