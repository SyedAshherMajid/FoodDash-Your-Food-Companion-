import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getRestaurantById, getRestaurantMenu } from '../services/restaurantApi';
import { addToCart, getCart } from '../services/cartApi';
import MenuItemCard from '../components/MenuItemCard';
import { HiStar, HiClock, HiCurrencyDollar, HiLocationMarker, HiShoppingCart, HiTrash, HiPlus, HiMinus } from 'react-icons/hi';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAuthStore } from '../store/useAuthStore';
import type { IMenuItem, IRestaurant } from '@shared/types';
import api from '../services/api';

const CATEGORY_ORDER = ['burger', 'pizza', 'pasta', 'salad', 'sandwich', 'dessert', 'drinks', 'other'];

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();

  const { data: restaurantResponse, isLoading: isLoadingRestaurant } = useQuery({
    queryKey: ['restaurant', id],
    queryFn: () => getRestaurantById(id!),
    enabled: !!id,
  });

  const { data: menuResponse, isLoading: isLoadingMenu } = useQuery({
    queryKey: ['menu', id],
    queryFn: () => getRestaurantMenu(id!),
    enabled: !!id,
  });

  const { data: cartData } = useQuery({
    queryKey: ['cart'],
    queryFn: getCart,
    enabled: isAuthenticated,
  });

  const addMutation = useMutation({
    mutationFn: (item: IMenuItem) =>
      addToCart({ menuItemId: item._id as string, quantity: 1 }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (menuItemId: string) => {
      const res = await api.delete(`/cart/item/${menuItemId}`);
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });

  const clearMutation = useMutation({
    mutationFn: async () => {
      const res = await api.delete('/cart/clear');
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });

  const handleAddToCart = (item: IMenuItem) => {
    if (!isAuthenticated) {
      toast.error('Please log in to add items to your cart');
      navigate('/login');
      return;
    }
    addMutation.mutate(item, {
      onSuccess: () => toast.success(`${item.name} added to cart!`),
      onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to add item'),
    });
  };

  if (isLoadingRestaurant || isLoadingMenu) {
    return (
      <div className="min-h-screen flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const restaurant: IRestaurant = restaurantResponse?.data;
  const menu: IMenuItem[] = menuResponse?.data || [];
  const cart = cartData?.data;
  const cartItems = cart?.items || [];
  const cartTotal = cart?.total || 0;
  const cartCount = cartItems.reduce((sum: number, i: any) => sum + i.quantity, 0);

  if (!restaurant) {
    return <div className="text-center py-20 text-xl font-medium">Restaurant not found</div>;
  }

  // Group menu items by category in defined order
  const groupedMenu: Record<string, IMenuItem[]> = {};
  CATEGORY_ORDER.forEach((cat) => {
    const items = menu.filter((item) => (item.category || 'other') === cat);
    if (items.length) groupedMenu[cat] = items;
  });
  // Add any unexpected categories
  menu.forEach((item) => {
    const cat = item.category || 'other';
    if (!groupedMenu[cat]) groupedMenu[cat] = [];
    if (!groupedMenu[cat].includes(item)) groupedMenu[cat].push(item);
  });

  return (
    <div className="pb-20">
      {/* Hero banner */}
      <div className="relative h-[40vh] min-h-[300px] w-full bg-dark">
        <img
          src={restaurant.coverImage || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80'}
          alt={restaurant.name}
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-dark to-transparent" />
        <div className="absolute bottom-0 left-0 w-full p-8">
          <div className="max-w-7xl mx-auto">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-bold text-white mb-4"
            >
              {restaurant.name}
            </motion.h1>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex flex-wrap items-center gap-4 text-gray-200"
            >
              <div className="flex items-center bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-full">
                <HiStar className="text-yellow-400 w-5 h-5 mr-1.5" />
                <span className="font-semibold text-white">{restaurant.rating?.toFixed(1) || 'New'}</span>
                <span className="ml-1 text-gray-300">({restaurant.reviewCount || 0})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <HiClock className="w-5 h-5 text-primary" />
                <span>{restaurant.deliveryTime}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <HiCurrencyDollar className="w-5 h-5 text-primary" />
                <span>${restaurant.deliveryFee?.toFixed(2)} delivery</span>
              </div>
              <div className="flex items-center gap-1.5">
                <HiLocationMarker className="w-5 h-5 text-primary" />
                <span>{restaurant.address?.city}, {restaurant.address?.state}</span>
              </div>
            </motion.div>
            {restaurant.cuisines && restaurant.cuisines.length > 0 && (
              <div className="flex gap-2 mt-4 flex-wrap">
                {restaurant.cuisines.map((c) => (
                  <span key={c} className="bg-white/15 backdrop-blur-sm text-white text-xs font-semibold px-3 py-1 rounded-full border border-white/20">
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">

          {/* Menu */}
          <div className="lg:col-span-2">
            {menu.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
                <h3 className="text-xl font-bold text-dark mb-2">No menu items yet</h3>
                <p className="text-gray-500">This restaurant hasn't added any dishes yet.</p>
              </div>
            ) : (
              Object.entries(groupedMenu).map(([category, items]) => (
                <div key={category} className="mb-12">
                  <h2 className="text-2xl font-bold text-dark capitalize mb-6 flex items-center gap-4">
                    {category.replace(/_/g, ' ')}
                    <span className="flex-1 h-px bg-gray-200" />
                    <span className="text-base font-medium text-gray-400">{items.length} item{items.length !== 1 ? 's' : ''}</span>
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {items.map((item) => (
                      <MenuItemCard key={item._id as string} item={item} onAdd={handleAddToCart} />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Sidebar */}
          <div className="lg:col-span-1 hidden lg:block">
            <div className="sticky top-24 bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-200/40 overflow-hidden">
              {/* Cart header */}
              <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HiShoppingCart className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-bold text-dark">Your Cart</h3>
                  {cartCount > 0 && (
                    <span className="bg-primary text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
                {cartItems.length > 0 && (
                  <button
                    onClick={() => clearMutation.mutate()}
                    className="text-xs text-gray-400 hover:text-red-500 transition-colors flex items-center gap-1"
                  >
                    <HiTrash className="w-3.5 h-3.5" />
                    Clear
                  </button>
                )}
              </div>

              {/* Cart items */}
              <div className="px-6 py-4 max-h-72 overflow-y-auto">
                <AnimatePresence>
                  {cartItems.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="text-4xl mb-3">🛒</div>
                      <p className="text-gray-500 text-sm">Your cart is empty</p>
                      <p className="text-gray-400 text-xs mt-1">Add items from the menu</p>
                    </div>
                  ) : (
                    cartItems.map((cartItem: any) => (
                      <motion.div
                        key={cartItem._id}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-dark text-sm truncate">{cartItem.menuItem?.name}</p>
                          <p className="text-primary font-bold text-sm">${cartItem.itemTotal?.toFixed(2)}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => removeMutation.mutate(cartItem.menuItem?._id)}
                            className="w-6 h-6 rounded-lg bg-gray-100 hover:bg-red-100 text-gray-500 hover:text-red-500 flex items-center justify-center transition-colors"
                          >
                            <HiMinus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center font-bold text-sm">{cartItem.quantity}</span>
                          <button
                            onClick={() => addMutation.mutate(cartItem.menuItem)}
                            className="w-6 h-6 rounded-lg bg-gray-100 hover:bg-primary/10 text-gray-500 hover:text-primary flex items-center justify-center transition-colors"
                          >
                            <HiPlus className="w-3 h-3" />
                          </button>
                        </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>

              {/* Cart footer */}
              {cartItems.length > 0 && (
                <div className="px-6 pb-6 pt-2 border-t border-gray-100">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-gray-500 text-sm">Subtotal</span>
                    <span className="font-bold text-dark">${cartTotal.toFixed(2)}</span>
                  </div>
                  <button
                    onClick={() => navigate('/checkout')}
                    className="w-full bg-primary text-white py-3.5 rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
                  >
                    Go to Checkout — ${cartTotal.toFixed(2)}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile floating cart button */}
      <AnimatePresence>
        {cartItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 lg:hidden"
          >
            <button
              onClick={() => navigate('/checkout')}
              className="flex items-center gap-3 bg-primary text-white px-8 py-4 rounded-2xl font-bold shadow-2xl shadow-primary/40 hover:bg-primary/90 transition-colors"
            >
              <HiShoppingCart className="w-5 h-5" />
              <span>{cartCount} item{cartCount !== 1 ? 's' : ''}</span>
              <span className="opacity-70">·</span>
              <span>${cartTotal.toFixed(2)}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
