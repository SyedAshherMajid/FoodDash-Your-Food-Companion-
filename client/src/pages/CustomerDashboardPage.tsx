import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/useAuthStore';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { getMyOrders } from '../services/orderApi';
import {
  HiOutlineShoppingBag, HiOutlineCurrencyDollar, HiOutlineStar,
  HiOutlineClock, HiOutlineLocationMarker, HiArrowRight,
  HiOutlineChartBar, HiOutlineHeart,
} from 'react-icons/hi';

const STATUS_COLOR: Record<string, string> = {
  placed: 'bg-blue-100 text-blue-700',
  preparing: 'bg-yellow-100 text-yellow-700',
  out_for_delivery: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function CustomerDashboardPage() {
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: getMyOrders,
  });

  const orders = data?.data || [];

  // Compute stats
  const totalSpent = orders
    .filter((o: any) => o.status === 'delivered')
    .reduce((s: number, o: any) => s + o.total, 0);

  const totalOrders = orders.length;
  const deliveredCount = orders.filter((o: any) => o.status === 'delivered').length;
  const cancelledCount = orders.filter((o: any) => o.status === 'cancelled').length;
  const activeCount = orders.filter((o: any) => ['placed', 'preparing', 'out_for_delivery'].includes(o.status)).length;

  // Favourite restaurant
  const restFreq: Record<string, { name: string; count: number; image: string }> = {};
  orders.forEach((o: any) => {
    const id = o.restaurant?._id;
    if (!id) return;
    if (!restFreq[id]) restFreq[id] = { name: o.restaurant.name, count: 0, image: o.restaurant.coverImage || '' };
    restFreq[id].count++;
  });
  const favRestaurant = Object.values(restFreq).sort((a, b) => b.count - a.count)[0];

  // Monthly spending (last 6 months)
  const now = new Date();
  const monthly = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const spent = orders
      .filter((o: any) => {
        const od = new Date(o.createdAt);
        return o.status === 'delivered' && od >= d && od <= end;
      })
      .reduce((s: number, o: any) => s + o.total, 0);
    return { month: d.toLocaleString('default', { month: 'short' }), spent };
  });
  const maxSpent = Math.max(...monthly.map(m => m.spent), 1);

  // Order status breakdown
  const statusBreakdown = [
    { label: 'Delivered', count: deliveredCount, color: 'bg-green-500' },
    { label: 'Active', count: activeCount, color: 'bg-blue-500' },
    { label: 'Cancelled', count: cancelledCount, color: 'bg-red-400' },
  ];

  const recentOrders = orders.slice(0, 5);

  if (isLoading) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-dark">Hey, {user?.name?.split(' ')[0]}! 👋</h1>
          <p className="text-gray-500 mt-1">Here's your FoodDash activity summary</p>
        </div>
        <Link to="/restaurants"
          className="hidden md:flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20">
          Order Food <HiArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Spent', value: `$${totalSpent.toFixed(2)}`, icon: HiOutlineCurrencyDollar, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Total Orders', value: totalOrders, icon: HiOutlineShoppingBag, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Delivered', value: deliveredCount, icon: HiOutlineStar, color: 'text-yellow-600', bg: 'bg-yellow-50' },
          { label: 'Active Now', value: activeCount, icon: HiOutlineClock, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className={`${s.bg} ${s.color} w-10 h-10 rounded-xl flex items-center justify-center mb-3`}>
              <s.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-black text-dark">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Spending chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-dark">Monthly Spending</h2>
              <p className="text-xs text-gray-400">Last 6 months</p>
            </div>
            <HiOutlineChartBar className="w-5 h-5 text-gray-300" />
          </div>
          <div className="flex items-end gap-2 h-32">
            {monthly.map((m, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-dark">{m.spent > 0 ? `$${m.spent.toFixed(0)}` : ''}</span>
                <div className="w-full bg-gray-100 rounded-t-lg relative" style={{ height: 88 }}>
                  <motion.div
                    initial={{ height: 0 }} animate={{ height: `${(m.spent / maxSpent) * 100}%` }}
                    transition={{ delay: i * 0.08, duration: 0.5 }}
                    className="absolute bottom-0 w-full rounded-t-lg bg-gradient-to-t from-primary to-orange-300"
                  />
                </div>
                <span className="text-xs text-gray-400">{m.month}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Fav restaurant */}
          {favRestaurant && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-sm font-bold text-dark mb-3 flex items-center gap-2">
                <HiOutlineHeart className="w-4 h-4 text-red-400" /> Favourite Restaurant
              </h3>
              {favRestaurant.image && (
                <div className="h-20 rounded-xl overflow-hidden mb-3">
                  <img src={favRestaurant.image} alt={favRestaurant.name} className="w-full h-full object-cover" />
                </div>
              )}
              <p className="font-bold text-dark">{favRestaurant.name}</p>
              <p className="text-xs text-gray-400 mt-0.5">{favRestaurant.count} order{favRestaurant.count !== 1 ? 's' : ''}</p>
            </div>
          )}

          {/* Order breakdown */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-dark mb-4">Order Breakdown</h3>
            <div className="space-y-3">
              {statusBreakdown.map((s) => {
                const pct = totalOrders ? Math.round((s.count / totalOrders) * 100) : 0;
                return (
                  <div key={s.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-dark">{s.label}</span>
                      <span className="text-gray-400">{s.count} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6 }}
                        className={`h-full rounded-full ${s.color}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Delivery address */}
          {user?.addresses?.[0] && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-sm font-bold text-dark mb-2 flex items-center gap-2">
                <HiOutlineLocationMarker className="w-4 h-4 text-primary" /> Default Address
              </h3>
              <p className="text-xs text-gray-500">{(user.addresses[0] as any).street}</p>
              <p className="text-xs text-gray-500">{(user.addresses[0] as any).city}, {(user.addresses[0] as any).state}</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent orders */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-dark">Recent Orders</h2>
          <Link to="/orders" className="text-sm text-primary font-semibold hover:underline flex items-center gap-1">
            View All <HiArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <HiOutlineShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No orders yet — <Link to="/restaurants" className="text-primary font-semibold">explore restaurants!</Link></p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentOrders.map((order: any, i: number) => (
              <motion.div key={order._id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-4 p-4 rounded-2xl border border-gray-100 hover:border-primary/20 hover:bg-primary/2 transition-all group">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                  <img src={order.restaurant?.coverImage || ''} alt={order.restaurant?.name}
                    className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-dark truncate">{order.restaurant?.name}</p>
                  <p className="text-xs text-gray-400">{format(new Date(order.createdAt), 'MMM d, yyyy')} · {order.items?.length} item{order.items?.length !== 1 ? 's' : ''}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-black text-dark">${order.total?.toFixed(2)}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold capitalize ${STATUS_COLOR[order.status] || 'bg-gray-100 text-gray-600'}`}>
                    {order.status?.replace('_', ' ')}
                  </span>
                </div>
                <Link to={`/order/${order._id}`}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-primary">
                  <HiArrowRight className="w-5 h-5" />
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
