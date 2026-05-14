import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getRestaurants } from '../../services/restaurantApi';
import { useAuthStore } from '../../store/useAuthStore';
import api from '../../services/api';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineOfficeBuilding, HiOutlinePencil, HiOutlinePhotograph,
  HiOutlineClock, HiOutlineLocationMarker, HiCheckCircle,
  HiOutlineTag, HiOutlineStar, HiOutlineShoppingBag,
  HiOutlineCurrencyDollar, HiOutlineUsers,
} from 'react-icons/hi';

const COVER_IMAGES = [
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
];

const ALL_CUISINES = ['American', 'Italian', 'Japanese', 'Indian', 'Chinese', 'Mexican', 'Thai', 'Mediterranean', 'Burgers', 'Pizza', 'Sushi', 'Ramen', 'Pasta', 'Salads', 'Desserts', 'Drinks'];

const DEFAULT_FORM = {
  name: '', description: '', coverImage: COVER_IMAGES[0],
  deliveryTime: '25-35 min', deliveryFee: 2.99,
  cuisines: [] as string[],
  address: { street: '', city: '', state: '', zipCode: '', country: 'USA' },
  openingHours: { open: '09:00', close: '22:00' },
  isOpen: true,
};

export default function ChefRestaurantPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [isEditing, setIsEditing] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['chef-restaurant', user?._id],
    queryFn: () => getRestaurants({ owner: user?._id }),
    enabled: !!user?._id,
  });

  const restaurant = data?.data?.[0];

  useEffect(() => {
    if (restaurant) {
      setForm({
        name: restaurant.name || '',
        description: restaurant.description || '',
        coverImage: restaurant.coverImage || COVER_IMAGES[0],
        deliveryTime: restaurant.deliveryTime || '25-35 min',
        deliveryFee: restaurant.deliveryFee ?? 2.99,
        cuisines: restaurant.cuisines || [],
        address: restaurant.address || { street: '', city: '', state: '', zipCode: '', country: 'USA' },
        openingHours: restaurant.openingHours || { open: '09:00', close: '22:00' },
        isOpen: restaurant.isOpen !== false,
      });
    }
  }, [restaurant]);

  const saveMutation = useMutation({
    mutationFn: async (payload: typeof form) => {
      if (restaurant) {
        return api.put(`/restaurants/${restaurant._id}`, payload);
      }
      return api.post('/restaurants', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chef-restaurant'] });
      queryClient.invalidateQueries({ queryKey: ['restaurants'] });
      toast.success(restaurant ? 'Restaurant updated!' : 'Restaurant created!');
      setShowForm(false);
      setIsEditing(false);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to save restaurant'),
  });

  const toggleOpenMutation = useMutation({
    mutationFn: () => api.put(`/restaurants/${restaurant._id}`, { ...form, isOpen: !restaurant.isOpen }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chef-restaurant'] });
      toast.success(`Restaurant is now ${restaurant.isOpen ? 'closed' : 'open'}`);
    },
  });

  const handleCuisineToggle = (c: string) => {
    setForm((f) => ({
      ...f,
      cuisines: f.cuisines.includes(c) ? f.cuisines.filter((x) => x !== c) : [...f.cuisines, c],
    }));
  };

  const handleSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (form.cuisines.length === 0) { toast.error('Select at least one cuisine'); return; }
    saveMutation.mutate(form);
  };

  // Mock analytics
  const analytics = [
    { label: 'Total Orders', value: '342', icon: HiOutlineShoppingBag, color: 'text-blue-500', bg: 'bg-blue-50', trend: '+12%' },
    { label: 'Revenue This Month', value: '$4,821', icon: HiOutlineCurrencyDollar, color: 'text-green-500', bg: 'bg-green-50', trend: '+8%' },
    { label: 'Avg Rating', value: restaurant?.rating?.toFixed(1) || '4.7', icon: HiOutlineStar, color: 'text-yellow-500', bg: 'bg-yellow-50', trend: '+0.2' },
    { label: 'Repeat Customers', value: '68%', icon: HiOutlineUsers, color: 'text-purple-500', bg: 'bg-purple-50', trend: '+5%' },
  ];

  const weeklyData = [65, 78, 90, 81, 56, 95, 110];
  const maxVal = Math.max(...weeklyData);

  if (isLoading) return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark">My Restaurant</h1>
          <p className="text-gray-500 mt-1">Manage your restaurant profile and settings</p>
        </div>
        {restaurant ? (
          <div className="flex gap-3">
            <button
              onClick={() => toggleOpenMutation.mutate()}
              className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-colors ${
                restaurant.isOpen ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-700 hover:bg-red-200'
              }`}
            >
              {restaurant.isOpen ? '🟢 Currently Open' : '🔴 Currently Closed'}
            </button>
            <button
              onClick={() => { setIsEditing(true); setShowForm(true); }}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-bold text-sm hover:bg-primary/90 transition-colors"
            >
              <HiOutlinePencil className="w-4 h-4" /> Edit
            </button>
          </div>
        ) : (
          <button
            onClick={() => { setIsEditing(false); setForm(DEFAULT_FORM); setShowForm(true); }}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-bold text-sm hover:bg-primary/90 transition-colors"
          >
            <HiOutlineOfficeBuilding className="w-4 h-4" /> Create Restaurant
          </button>
        )}
      </div>

      {/* No restaurant yet */}
      {!restaurant && !showForm && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-gray-200">
          <HiOutlineOfficeBuilding className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-dark mb-2">No Restaurant Yet</h2>
          <p className="text-gray-500 mb-8 max-w-md mx-auto">
            Set up your restaurant profile to start receiving orders, managing your menu, and tracking your earnings.
          </p>
          <button
            onClick={() => { setIsEditing(false); setForm(DEFAULT_FORM); setShowForm(true); }}
            className="bg-primary text-white px-8 py-3.5 rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
          >
            Create My Restaurant
          </button>
        </motion.div>
      )}

      {/* Restaurant profile card */}
      {restaurant && !showForm && (
        <>
          {/* Cover image + info */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden mb-8">
            <div className="relative h-52">
              <img src={restaurant.coverImage} alt={restaurant.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-0 left-0 p-6">
                <h2 className="text-2xl font-bold text-white">{restaurant.name}</h2>
                <div className="flex items-center gap-3 mt-1">
                  {restaurant.cuisines?.map((c: string) => (
                    <span key={c} className="bg-white/20 text-white text-xs px-2.5 py-1 rounded-full">{c}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <HiOutlineStar className="w-5 h-5 text-yellow-500 mx-auto mb-1" />
                <p className="font-bold text-dark">{restaurant.rating?.toFixed(1) || '–'}</p>
                <p className="text-xs text-gray-500">{restaurant.reviewCount || 0} reviews</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <HiOutlineClock className="w-5 h-5 text-primary mx-auto mb-1" />
                <p className="font-bold text-dark">{restaurant.deliveryTime}</p>
                <p className="text-xs text-gray-500">Delivery time</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <HiOutlineTag className="w-5 h-5 text-green-500 mx-auto mb-1" />
                <p className="font-bold text-dark">${restaurant.deliveryFee?.toFixed(2)}</p>
                <p className="text-xs text-gray-500">Delivery fee</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <HiOutlineLocationMarker className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                <p className="font-bold text-dark text-sm">{restaurant.address?.city}</p>
                <p className="text-xs text-gray-500">{restaurant.address?.state}</p>
              </div>
            </div>
            <div className="px-6 pb-5 border-t border-gray-50 pt-4">
              <p className="text-gray-600 text-sm">{restaurant.description}</p>
            </div>
          </motion.div>

          {/* Analytics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {analytics.map((stat, i) => (
              <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                <div className={`${stat.bg} ${stat.color} w-10 h-10 rounded-xl flex items-center justify-center mb-3`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <p className="text-2xl font-black text-dark">{stat.value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
                <p className="text-xs text-green-500 font-semibold mt-1">{stat.trend} this month</p>
              </motion.div>
            ))}
          </div>

          {/* Weekly chart */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-dark">Weekly Orders</h3>
              <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1.5 rounded-full">Last 7 days</span>
            </div>
            <div className="flex items-end gap-3 h-28">
              {weeklyData.map((val, i) => {
                const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                const pct = (val / maxVal) * 100;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                    <span className="text-xs font-bold text-dark">{val}</span>
                    <div className="w-full rounded-t-lg bg-primary/20 relative" style={{ height: '80px' }}>
                      <div
                        className="absolute bottom-0 w-full rounded-t-lg bg-primary transition-all duration-500"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400">{days[i]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Create/Edit form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8">
              <h2 className="text-2xl font-bold text-dark mb-6">
                {isEditing ? 'Edit Restaurant' : 'Create Restaurant'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-6">

                {/* Cover image picker */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <HiOutlinePhotograph className="w-4 h-4" /> Cover Image
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {COVER_IMAGES.map((img) => (
                      <button
                        key={img} type="button"
                        onClick={() => setForm((f) => ({ ...f, coverImage: img }))}
                        className={`relative h-24 rounded-xl overflow-hidden border-3 transition-all ${
                          form.coverImage === img ? 'border-primary ring-2 ring-primary/40' : 'border-transparent'
                        }`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                        {form.coverImage === img && (
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <HiCheckCircle className="w-8 h-8 text-white drop-shadow-lg" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name & Description */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Restaurant Name *</label>
                    <input
                      value={form.name} required
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      placeholder="e.g. The Burger House"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">Delivery Time *</label>
                      <input
                        value={form.deliveryTime} required
                        onChange={(e) => setForm((f) => ({ ...f, deliveryTime: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                        placeholder="25-35 min"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">Delivery Fee ($) *</label>
                      <input
                        type="number" step="0.01" min="0" value={form.deliveryFee} required
                        onChange={(e) => setForm((f) => ({ ...f, deliveryFee: parseFloat(e.target.value) || 0 }))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">Description *</label>
                  <textarea
                    value={form.description} required rows={3}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                    placeholder="Describe your restaurant, specialities, and what makes it unique..."
                  />
                </div>

                {/* Cuisines */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3">Cuisines * (select at least one)</label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_CUISINES.map((c) => (
                      <button
                        key={c} type="button"
                        onClick={() => handleCuisineToggle(c)}
                        className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                          form.cuisines.includes(c)
                            ? 'bg-primary text-white shadow-sm shadow-primary/30'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Address */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <HiOutlineLocationMarker className="w-4 h-4" /> Address
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <input
                        value={form.address.street} required
                        onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, street: e.target.value } }))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                        placeholder="Street address"
                      />
                    </div>
                    <input
                      value={form.address.city} required
                      onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, city: e.target.value } }))}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      placeholder="City"
                    />
                    <input
                      value={form.address.state} required
                      onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, state: e.target.value } }))}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      placeholder="State"
                    />
                    <input
                      value={form.address.zipCode} required
                      onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, zipCode: e.target.value } }))}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      placeholder="ZIP Code"
                    />
                    <input
                      value={form.address.country} required
                      onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, country: e.target.value } }))}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      placeholder="Country"
                    />
                  </div>
                </div>

                {/* Opening hours */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <HiOutlineClock className="w-4 h-4" /> Opening Hours
                  </label>
                  <div className="flex gap-4 items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500 font-medium">Opens</span>
                      <input
                        type="time" value={form.openingHours.open}
                        onChange={(e) => setForm((f) => ({ ...f, openingHours: { ...f.openingHours, open: e.target.value } }))}
                        className="px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <span className="text-gray-400">—</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500 font-medium">Closes</span>
                      <input
                        type="time" value={form.openingHours.close}
                        onChange={(e) => setForm((f) => ({ ...f, openingHours: { ...f.openingHours, close: e.target.value } }))}
                        className="px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setIsEditing(false); }}
                    className="flex-1 py-3.5 rounded-xl border border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saveMutation.isPending}
                    className="flex-1 py-3.5 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-lg shadow-primary/20"
                  >
                    {saveMutation.isPending ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Restaurant'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
