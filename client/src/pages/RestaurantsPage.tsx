import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getRestaurants } from '../services/restaurantApi';
import RestaurantCard from '../components/RestaurantCard';
import { HiOutlineSearch, HiOutlineAdjustments } from 'react-icons/hi';
import { motion, AnimatePresence } from 'framer-motion';
import type { IRestaurant } from '@shared/types';

const CUISINES = ['All', 'American', 'Italian', 'Japanese', 'Indian', 'Burgers', 'Pizza', 'Sushi'];
const SORT_OPTIONS = [
  { value: 'rating', label: 'Top Rated' },
  { value: 'deliveryFee', label: 'Delivery Fee' },
  { value: 'deliveryTime', label: 'Fastest Delivery' },
];

export default function RestaurantsPage() {
  const [search, setSearch] = useState('');
  const [activeCuisine, setActiveCuisine] = useState('All');
  const [sortBy, setSortBy] = useState('rating');
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['restaurants'],
    queryFn: () => getRestaurants(),
  });

  const restaurants: IRestaurant[] = data?.data || [];

  const filtered = restaurants
    .filter((r) => {
      const matchSearch =
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.cuisines?.some((c) => c.toLowerCase().includes(search.toLowerCase()));
      const matchCuisine =
        activeCuisine === 'All' ||
        r.cuisines?.some((c) => c.toLowerCase() === activeCuisine.toLowerCase());
      return matchSearch && matchCuisine;
    })
    .sort((a, b) => {
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      if (sortBy === 'deliveryFee') return (a.deliveryFee || 0) - (b.deliveryFee || 0);
      if (sortBy === 'deliveryTime') return (a.deliveryTime || '').localeCompare(b.deliveryTime || '');
      return 0;
    });

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <div className="bg-dark text-white py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-extrabold mb-3"
          >
            All Restaurants
          </motion.h1>
          <p className="text-gray-400 text-lg mb-8">
            {restaurants.length} restaurants available
          </p>

          {/* Search + Filter row */}
          <div className="flex gap-3 max-w-2xl">
            <div className="relative flex-1">
              <HiOutlineSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or cuisine..."
                className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <button
              onClick={() => setShowFilters((v) => !v)}
              className={`flex items-center gap-2 px-5 py-3.5 rounded-xl border font-semibold transition-colors ${
                showFilters
                  ? 'bg-primary border-primary text-white'
                  : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
              }`}
            >
              <HiOutlineAdjustments className="w-5 h-5" />
              Filters
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Filter bar */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-8"
            >
              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-wrap gap-6 items-center">
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Sort By</p>
                  <div className="flex gap-2">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setSortBy(opt.value)}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                          sortBy === opt.value
                            ? 'bg-primary text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Cuisine pills */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-8 scrollbar-hide">
          {CUISINES.map((cuisine) => (
            <button
              key={cuisine}
              onClick={() => setActiveCuisine(cuisine)}
              className={`flex-shrink-0 px-5 py-2.5 rounded-full font-semibold text-sm transition-all ${
                activeCuisine === cuisine
                  ? 'bg-primary text-white shadow-lg shadow-primary/30'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-primary hover:text-primary'
              }`}
            >
              {cuisine}
            </button>
          ))}
        </div>

        {/* Results */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden border border-gray-100 animate-pulse">
                <div className="h-48 bg-gray-200" />
                <div className="p-5 space-y-3">
                  <div className="h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-full" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <>
            <p className="text-gray-500 text-sm mb-6">{filtered.length} restaurant{filtered.length !== 1 ? 's' : ''} found</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filtered.map((restaurant, index) => (
                <motion.div
                  key={restaurant._id as string}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <RestaurantCard restaurant={restaurant} />
                </motion.div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-24 bg-white rounded-3xl border border-dashed border-gray-200">
            <div className="text-5xl mb-4">🍽️</div>
            <h3 className="text-2xl font-bold text-dark mb-2">No restaurants found</h3>
            <p className="text-gray-500">Try adjusting your search or filters.</p>
            <button
              onClick={() => { setSearch(''); setActiveCuisine('All'); }}
              className="mt-6 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
