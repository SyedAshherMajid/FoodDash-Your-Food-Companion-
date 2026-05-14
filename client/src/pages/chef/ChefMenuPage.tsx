import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import { getRestaurants } from '../../services/restaurantApi';
import { getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem } from '../../services/menuApi';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  HiOutlinePlusCircle, HiOutlinePencil, HiOutlineTrash, HiOutlineX,
  HiOutlinePhotograph, HiOutlineTag, HiOutlineCheckCircle,
  HiOutlineExclamationCircle, HiOutlineSearch,
} from 'react-icons/hi';
import type { IMenuItem } from '@shared/types';

const FOOD_CATEGORIES = ['burger', 'pizza', 'sandwich', 'hot_dog', 'salad', 'dessert', 'drinks', 'other'] as const;
const MEAL_TIMES = ['all', 'breakfast', 'lunch', 'dinner'] as const;

const menuItemFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  description: z.string().min(1, 'Description is required'),
  price: z.coerce.number().positive('Price must be positive'),
  image: z.string().url('Must be a valid URL'),
  category: z.enum(FOOD_CATEGORIES),
  mealTime: z.enum(MEAL_TIMES).optional(),
  ingredients: z.string().optional(),
});

type MenuItemForm = z.infer<typeof menuItemFormSchema>;

const categoryColors: Record<string, string> = {
  burger: 'bg-orange-100 text-orange-700',
  pizza: 'bg-red-100 text-red-700',
  sandwich: 'bg-yellow-100 text-yellow-700',
  hot_dog: 'bg-pink-100 text-pink-700',
  salad: 'bg-green-100 text-green-700',
  dessert: 'bg-purple-100 text-purple-700',
  drinks: 'bg-blue-100 text-blue-700',
  other: 'bg-gray-100 text-gray-700',
};

function MenuItemModal({
  item,
  restaurantId,
  onClose,
}: {
  item: IMenuItem | null;
  restaurantId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEditing = !!item;

  const { register, handleSubmit, formState: { errors } } = useForm<MenuItemForm>({
    resolver: zodResolver(menuItemFormSchema),
    defaultValues: isEditing
      ? {
          name: item.name,
          description: item.description,
          price: item.price,
          image: item.image,
          category: item.category,
          mealTime: item.mealTime,
          ingredients: item.ingredients?.join(', '),
        }
      : { mealTime: 'all', category: 'burger' },
  });

  const saveMutation = useMutation({
    mutationFn: (data: MenuItemForm) => {
      const payload = {
        ...data,
        ingredients: data.ingredients ? data.ingredients.split(',').map(s => s.trim()).filter(Boolean) : [],
      };
      return isEditing
        ? updateMenuItem(restaurantId, item._id, payload)
        : createMenuItem(restaurantId, payload);
    },
    onSuccess: () => {
      toast.success(isEditing ? 'Menu item updated!' : 'Menu item created!');
      queryClient.invalidateQueries({ queryKey: ['chef-menu', restaurantId] });
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to save item'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
          <h2 className="text-xl font-bold text-dark">{isEditing ? 'Edit Menu Item' : 'Add New Item'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <HiOutlineX className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit(data => saveMutation.mutate(data))} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Item Name</label>
            <input
              {...register('name')}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50"
              placeholder="e.g. Classic Cheeseburger"
            />
            {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Description</label>
            <textarea
              {...register('description')}
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50 resize-none"
              placeholder="Describe this dish..."
            />
            {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-dark mb-1.5">Price ($)</label>
              <input
                {...register('price')}
                type="number"
                step="0.01"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50"
                placeholder="0.00"
              />
              {errors.price && <p className="mt-1 text-xs text-red-500">{errors.price.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-dark mb-1.5">Category</label>
              <select
                {...register('category')}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50 capitalize"
              >
                {FOOD_CATEGORIES.map(cat => (
                  <option key={cat} value={cat} className="capitalize">{cat.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Meal Time</label>
            <select
              {...register('mealTime')}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50 capitalize"
            >
              {MEAL_TIMES.map(t => (
                <option key={t} value={t} className="capitalize">{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Image URL</label>
            <input
              {...register('image')}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50"
              placeholder="https://..."
            />
            {errors.image && <p className="mt-1 text-xs text-red-500">{errors.image.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Ingredients <span className="text-gray-400 font-normal">(comma separated)</span></label>
            <input
              {...register('ingredients')}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50"
              placeholder="lettuce, tomato, cheese..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors disabled:opacity-60 shadow-lg shadow-primary/20"
            >
              {saveMutation.isPending ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Item'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function DeleteConfirmModal({ item, restaurantId, onClose }: { item: IMenuItem; restaurantId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: () => deleteMenuItem(restaurantId, item._id),
    onSuccess: () => {
      toast.success('Item deleted');
      queryClient.invalidateQueries({ queryKey: ['chef-menu', restaurantId] });
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 text-center"
      >
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <HiOutlineExclamationCircle className="w-8 h-8 text-red-500" />
        </div>
        <h3 className="text-xl font-bold text-dark mb-2">Delete Item?</h3>
        <p className="text-gray-500 mb-6">
          Are you sure you want to delete <strong>"{item.name}"</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button
            onClick={() => deleteMutation.mutate()}
            disabled={deleteMutation.isPending}
            className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 transition-colors disabled:opacity-60"
          >
            {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function ChefMenuPage() {
  const { user } = useAuthStore();
  const [modalItem, setModalItem] = useState<IMenuItem | 'new' | null>(null);
  const [deleteItem, setDeleteItem] = useState<IMenuItem | null>(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const { data: restaurantData } = useQuery({
    queryKey: ['chef-restaurant', user?._id],
    queryFn: () => getRestaurants({ owner: user?._id }),
    enabled: !!user?._id,
  });
  const restaurant = restaurantData?.data?.[0];

  const { data: menuData, isLoading } = useQuery({
    queryKey: ['chef-menu', restaurant?._id],
    queryFn: () => getMenuItems(restaurant!._id),
    enabled: !!restaurant?._id,
  });
  const items: IMenuItem[] = menuData?.data || [];

  const filtered = items.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCategory === 'all' || item.category === filterCategory;
    return matchSearch && matchCat;
  });

  if (!restaurant && !isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <HiOutlineTag className="w-10 h-10 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-dark mb-2">No Restaurant Found</h2>
        <p className="text-gray-500">You need to create a restaurant before managing your menu.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark">Menu Management</h1>
          <p className="text-gray-500 mt-1">
            {restaurant?.name} &mdash; <span className="font-semibold">{items.length}</span> items
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setModalItem('new')}
          className="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-primary/25 hover:bg-primary/90 transition-colors"
        >
          <HiOutlinePlusCircle className="w-5 h-5" />
          Add New Item
        </motion.button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-white"
            placeholder="Search menu items..."
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setFilterCategory('all')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${filterCategory === 'all' ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-white border border-gray-200 text-gray-600 hover:border-primary hover:text-primary'}`}
          >
            All
          </button>
          {FOOD_CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all ${filterCategory === cat ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-white border border-gray-200 text-gray-600 hover:border-primary hover:text-primary'}`}
            >
              {cat.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 overflow-hidden animate-pulse">
              <div className="h-44 bg-gray-100" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-gray-100 rounded w-3/4" />
                <div className="h-3 bg-gray-100 rounded w-full" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && filtered.length === 0 && (
        <div className="bg-white rounded-3xl border border-gray-100 p-16 text-center shadow-sm">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <HiOutlinePhotograph className="w-10 h-10 text-gray-300" />
          </div>
          <h3 className="text-xl font-bold text-dark mb-2">No items found</h3>
          <p className="text-gray-500 mb-6">
            {search || filterCategory !== 'all' ? 'Try adjusting your filters.' : 'Start building your menu by adding your first item.'}
          </p>
          {!search && filterCategory === 'all' && (
            <button
              onClick={() => setModalItem('new')}
              className="inline-flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
            >
              <HiOutlinePlusCircle className="w-5 h-5" />
              Add First Item
            </button>
          )}
        </div>
      )}

      {/* Menu Grid */}
      {!isLoading && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((item, index) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-all group"
            >
              <div className="relative h-44 overflow-hidden bg-gray-50">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize ${categoryColors[item.category] || 'bg-gray-100 text-gray-700'}`}>
                    {item.category.replace('_', ' ')}
                  </span>
                </div>
                <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => setModalItem(item)}
                    className="w-8 h-8 bg-white rounded-lg shadow-md flex items-center justify-center hover:bg-primary hover:text-white transition-colors"
                  >
                    <HiOutlinePencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteItem(item)}
                    className="w-8 h-8 bg-white rounded-lg shadow-md flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors"
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                </div>
                {item.isSoldOut && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <span className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold">Sold Out</span>
                  </div>
                )}
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-bold text-dark text-sm leading-tight flex-1">{item.name}</h3>
                  <span className="text-primary font-black text-base whitespace-nowrap">${item.price.toFixed(2)}</span>
                </div>
                <p className="text-gray-400 text-xs line-clamp-2 mb-3">{item.description}</p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <span className="text-yellow-400">★</span>
                    <span className="font-semibold">{item.rating.toFixed(1)}</span>
                    <span>({item.reviewCount})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.isAvailable ? (
                      <span className="flex items-center gap-1 text-xs text-green-600 font-semibold">
                        <HiOutlineCheckCircle className="w-3.5 h-3.5" />
                        Available
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-red-500 font-semibold">
                        <HiOutlineExclamationCircle className="w-3.5 h-3.5" />
                        Unavailable
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Modals */}
      <AnimatePresence>
        {modalItem && restaurant && (
          <MenuItemModal
            item={modalItem === 'new' ? null : modalItem}
            restaurantId={restaurant._id}
            onClose={() => setModalItem(null)}
          />
        )}
        {deleteItem && restaurant && (
          <DeleteConfirmModal
            item={deleteItem}
            restaurantId={restaurant._id}
            onClose={() => setDeleteItem(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
