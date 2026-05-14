import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import { getRestaurants } from '../../services/restaurantApi';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HiOutlineCurrencyDollar, HiOutlineShoppingBag, HiOutlineStar,
  HiOutlineUsers, HiOutlineChartBar, HiOutlineClock,
  HiArrowRight, HiOutlineOfficeBuilding, HiTrendingUp,
} from 'react-icons/hi';
import api from '../../services/api';

const STATUS_COLOR: Record<string, string> = {
  placed: 'bg-blue-100 text-blue-700',
  preparing: 'bg-yellow-100 text-yellow-700',
  out_for_delivery: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function ChefDashboardPage() {
  const { user } = useAuthStore();

  const { data: restaurantData } = useQuery({
    queryKey: ['chef-restaurant', user?._id],
    queryFn: () => getRestaurants({ owner: user?._id }),
    enabled: !!user?._id,
  });
  const restaurant = restaurantData?.data?.[0];

  const { data: ordersData } = useQuery({
    queryKey: ['chef-orders', restaurant?._id],
    queryFn: () => api.get(`/orders/restaurant/${restaurant._id}`).then(r => r.data),
    enabled: !!restaurant?._id,
  });
  const orders = ordersData?.data || [];

  const { data: menuData } = useQuery({
    queryKey: ['menu', restaurant?._id],
    queryFn: () => api.get(`/restaurants/${restaurant._id}/menu`).then(r => r.data),
    enabled: !!restaurant?._id,
  });
  const menuItems = menuData?.data || [];

  const { data: reviewsData } = useQuery({
    queryKey: ['reviews', restaurant?._id],
    queryFn: () => api.get(`/reviews?restaurant=${restaurant._id}`).then(r => r.data),
    enabled: !!restaurant?._id,
  });
  const reviews = reviewsData?.data || [];

  // Compute real stats
  const totalRevenue = orders.filter((o: any) => o.status === 'delivered').reduce((s: number, o: any) => s + o.total, 0);
  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o: any) => ['placed', 'preparing'].includes(o.status)).length;
  const avgRating = reviews.length > 0 ? (reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length).toFixed(1) : restaurant?.rating?.toFixed(1) || '–';
  const recentOrders = orders.slice(0, 6);

  // Popular items: count occurrences across all orders
  const itemFreq: Record<string, { name: string; count: number; price: number; image: string }> = {};
  orders.forEach((order: any) => {
    order.items?.forEach((item: any) => {
      const id = item.menuItem?._id || item.menuItem;
      if (!id) return;
      if (!itemFreq[id]) itemFreq[id] = { name: item.menuItem?.name || 'Unknown', count: 0, price: item.menuItem?.price || 0, image: item.menuItem?.image || '' };
      itemFreq[id].count += item.quantity;
    });
  });
  const popularItems = Object.values(itemFreq).sort((a, b) => b.count - a.count).slice(0, 4);
  if (popularItems.length === 0 && menuItems.length > 0) {
    menuItems.slice(0, 4).forEach((mi: any) => popularItems.push({ name: mi.name, count: 0, price: mi.price, image: mi.image }));
  }

  // Weekly orders chart (last 7 days)
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toDateString();
    const count = orders.filter((o: any) => new Date(o.createdAt).toDateString() === dateStr).length;
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return { day: days[d.getDay()], count };
  });
  const maxCount = Math.max(...last7.map(d => d.count), 1);

  const stats = [
    { label: 'Total Revenue', value: `$${totalRevenue.toFixed(2)}`, icon: HiOutlineCurrencyDollar, color: 'text-green-500', bg: 'bg-green-50', trend: '+12%' },
    { label: 'Total Orders', value: String(totalOrders), icon: HiOutlineShoppingBag, color: 'text-blue-500', bg: 'bg-blue-50', trend: `${pendingOrders} pending` },
    { label: 'Avg Rating', value: String(avgRating), icon: HiOutlineStar, color: 'text-yellow-500', bg: 'bg-yellow-50', trend: `${reviews.length} reviews` },
    { label: 'Menu Items', value: String(menuItems.length), icon: HiOutlineChartBar, color: 'text-purple-500', bg: 'bg-purple-50', trend: 'active' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark">Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
          <p className="text-gray-500 mt-1">
            {restaurant ? `Managing ${restaurant.name}` : 'Set up your restaurant to get started'}
          </p>
        </div>
        {restaurant && (
          <div className="hidden md:flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm">
            <span className={`w-2.5 h-2.5 rounded-full ${restaurant.isOpen ? 'bg-green-400' : 'bg-red-400'}`} />
            <span className="text-sm font-semibold text-gray-700">{restaurant.isOpen ? 'Open' : 'Closed'}</span>
          </div>
        )}
      </div>

      {/* No restaurant CTA */}
      {!restaurant && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="bg-gradient-to-r from-primary to-orange-400 rounded-2xl p-8 text-white mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold mb-1">Set Up Your Restaurant</h2>
            <p className="text-white/80 text-sm">Create your restaurant profile to start receiving orders</p>
          </div>
          <Link to="/chef/restaurant"
            className="flex items-center gap-2 bg-white text-primary font-bold px-6 py-3 rounded-xl hover:bg-white/90 transition-colors flex-shrink-0 ml-4">
            <HiOutlineOfficeBuilding className="w-5 h-5" /> Get Started
          </Link>
        </motion.div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
            className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <div className={`${stat.bg} ${stat.color} p-2.5 rounded-xl`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <span className="text-xs text-green-500 font-semibold flex items-center gap-0.5">
                <HiTrendingUp className="w-3 h-3" /> {stat.trend}
              </span>
            </div>
            <p className="text-2xl font-black text-dark">{stat.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Weekly chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-dark">Orders This Week</h2>
            <Link to="/chef/orders" className="text-sm text-primary font-semibold hover:underline flex items-center gap-1">
              View All <HiArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex items-end gap-2 h-32">
            {last7.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-dark">{d.count || ''}</span>
                <div className="w-full relative rounded-t-lg" style={{ height: '88px', background: '#f3f4f6' }}>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${(d.count / maxCount) * 100}%` }}
                    transition={{ delay: i * 0.05, duration: 0.4 }}
                    className="absolute bottom-0 w-full rounded-t-lg bg-primary"
                  />
                </div>
                <span className="text-xs text-gray-400">{d.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Popular items */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-dark">Top Items</h2>
            <Link to="/chef/menu" className="text-sm text-primary font-semibold hover:underline">Manage</Link>
          </div>
          <div className="space-y-3">
            {popularItems.length > 0 ? popularItems.map((item, i) => (
              <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-lg">🍽️</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-dark text-sm truncate">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.count} orders</p>
                </div>
                <span className="text-sm font-bold text-primary">${item.price.toFixed(2)}</span>
              </div>
            )) : (
              <div className="text-center py-6 text-gray-400 text-sm">
                <HiOutlineChartBar className="w-8 h-8 mx-auto mb-2 opacity-40" />
                No orders yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-dark">Recent Orders</h2>
          <Link to="/chef/orders" className="text-sm text-primary font-semibold hover:underline flex items-center gap-1">
            View All <HiArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <HiOutlineShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No orders yet. Share your restaurant to get started!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 text-xs uppercase tracking-wider">
                  <th className="pb-3 font-semibold">Order</th>
                  <th className="pb-3 font-semibold">Customer</th>
                  <th className="pb-3 font-semibold">Items</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Time</th>
                  <th className="pb-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order: any) => (
                  <tr key={order._id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                    <td className="py-3.5 font-bold text-dark">#{order.orderId}</td>
                    <td className="py-3.5 text-gray-600">{order.customer?.name || 'Customer'}</td>
                    <td className="py-3.5 text-gray-500">{order.items?.length} item{order.items?.length !== 1 ? 's' : ''}</td>
                    <td className="py-3.5 font-bold text-dark">${order.total?.toFixed(2)}</td>
                    <td className="py-3.5 text-gray-400 text-xs flex items-center gap-1 pt-4">
                      <HiOutlineClock className="w-3.5 h-3.5" />
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize ${STATUS_COLOR[order.status] || 'bg-gray-100 text-gray-700'}`}>
                        {order.status?.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        {[
          { to: '/chef/restaurant', icon: HiOutlineOfficeBuilding, label: 'Restaurant', desc: 'Manage profile', color: 'from-orange-400 to-primary' },
          { to: '/chef/menu', icon: HiOutlineChartBar, label: 'Menu', desc: `${menuItems.length} items`, color: 'from-purple-400 to-purple-600' },
          { to: '/chef/orders', icon: HiOutlineShoppingBag, label: 'Orders', desc: `${pendingOrders} pending`, color: 'from-blue-400 to-blue-600' },
          { to: '/chef/wallet', icon: HiOutlineCurrencyDollar, label: 'Wallet', desc: `$${totalRevenue.toFixed(0)} earned`, color: 'from-green-400 to-green-600' },
        ].map((link) => (
          <Link key={link.to} to={link.to}
            className={`bg-gradient-to-br ${link.color} rounded-2xl p-5 text-white hover:opacity-90 transition-opacity group`}>
            <link.icon className="w-7 h-7 mb-3 opacity-90" />
            <p className="font-bold text-base">{link.label}</p>
            <p className="text-white/70 text-xs mt-0.5">{link.desc}</p>
            <HiArrowRight className="w-4 h-4 mt-3 group-hover:translate-x-1 transition-transform" />
          </Link>
        ))}
      </div>
    </div>
  );
}
