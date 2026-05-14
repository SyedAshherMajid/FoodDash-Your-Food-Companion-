import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import { getRestaurants } from '../../services/restaurantApi';
import { getRestaurantOrders, updateOrderStatus } from '../../services/orderApi';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  HiOutlineShoppingBag, HiOutlineClock, HiOutlineCheckCircle,
  HiOutlineX, HiOutlineLocationMarker, HiOutlineChevronDown,
  HiOutlineRefresh,
} from 'react-icons/hi';
import type { IOrder } from '@shared/types';

type OrderStatus = 'placed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'payment_failed';

const STATUS_TABS: { label: string; value: string; color: string }[] = [
  { label: 'All', value: 'all', color: 'bg-gray-100 text-gray-700' },
  { label: 'New', value: 'placed', color: 'bg-blue-100 text-blue-700' },
  { label: 'Preparing', value: 'preparing', color: 'bg-yellow-100 text-yellow-700' },
  { label: 'Out for Delivery', value: 'out_for_delivery', color: 'bg-purple-100 text-purple-700' },
  { label: 'Delivered', value: 'delivered', color: 'bg-green-100 text-green-700' },
  { label: 'Cancelled', value: 'cancelled', color: 'bg-red-100 text-red-700' },
];

const NEXT_STATUS: Record<string, OrderStatus | null> = {
  placed: 'preparing',
  preparing: 'out_for_delivery',
  out_for_delivery: 'delivered',
  delivered: null,
  cancelled: null,
  payment_failed: null,
};

const STATUS_LABEL: Record<string, string> = {
  placed: 'New Order',
  preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  payment_failed: 'Payment Failed',
};

const statusStyle: Record<string, string> = {
  placed: 'bg-blue-100 text-blue-800',
  preparing: 'bg-yellow-100 text-yellow-800',
  out_for_delivery: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  payment_failed: 'bg-red-100 text-red-800',
};

function OrderCard({ order, onStatusUpdate }: { order: IOrder; onStatusUpdate: (id: string, status: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const nextStatus = NEXT_STATUS[order.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <HiOutlineShoppingBag className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-dark">#{order.orderId}</span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusStyle[order.status]}`}>
                  {STATUS_LABEL[order.status]}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1 text-sm text-gray-500 flex-wrap">
                <span className="flex items-center gap-1">
                  <HiOutlineClock className="w-3.5 h-3.5" />
                  {format(new Date(order.createdAt), 'MMM dd • h:mm a')}
                </span>
                <span>•</span>
                <span>{order.items.length} items</span>
                <span>•</span>
                <span className="font-semibold text-dark">${order.total.toFixed(2)}</span>
              </div>
              {order.deliveryAddress && (
                <div className="flex items-start gap-1 mt-1 text-xs text-gray-400">
                  <HiOutlineLocationMarker className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                  <span>{order.deliveryAddress.street}, {order.deliveryAddress.city}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:flex-col sm:items-end flex-wrap">
            {nextStatus && (
              <button
                onClick={() => onStatusUpdate(order._id, nextStatus)}
                className="flex items-center gap-1.5 bg-primary text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20"
              >
                <HiOutlineCheckCircle className="w-4 h-4" />
                Mark {STATUS_LABEL[nextStatus]}
              </button>
            )}
            {order.status === 'placed' && (
              <button
                onClick={() => onStatusUpdate(order._id, 'cancelled')}
                className="flex items-center gap-1.5 border border-red-200 text-red-500 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-red-50 transition-colors"
              >
                <HiOutlineX className="w-4 h-4" />
                Cancel
              </button>
            )}
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-dark transition-colors px-2 py-1"
            >
              {expanded ? 'Hide' : 'Details'}
              <HiOutlineChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-gray-50"
          >
            <div className="p-5 bg-gray-50/50">
              <h4 className="text-sm font-bold text-dark mb-3">Order Items</h4>
              <div className="space-y-2">
                {order.items.map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 bg-primary/10 text-primary rounded-lg flex items-center justify-center text-xs font-bold">
                        {item.quantity}x
                      </span>
                      <span className="text-dark font-medium">{item.menuItem?.name || 'Item'}</span>
                    </div>
                    <span className="font-semibold text-dark">${item.itemTotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100 space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span><span>${order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Delivery Fee</span><span>${order.deliveryFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Tax</span><span>${order.tax.toFixed(2)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span><span>-${order.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-dark pt-2 border-t border-gray-100 text-base">
                  <span>Total</span><span className="text-primary">${order.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs text-gray-400">
                <span className="capitalize">Payment: {order.paymentMethod}</span>
                <span>•</span>
                <span className="capitalize">{order.isDelivery ? 'Delivery' : 'Pickup'}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function ChefOrdersPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('all');

  const { data: restaurantData } = useQuery({
    queryKey: ['chef-restaurant', user?._id],
    queryFn: () => getRestaurants({ owner: user?._id }),
    enabled: !!user?._id,
  });
  const restaurant = restaurantData?.data?.[0];

  const { data: ordersData, isLoading } = useQuery({
    queryKey: ['chef-orders', restaurant?._id],
    queryFn: () => getRestaurantOrders(restaurant!._id),
    enabled: !!restaurant?._id,
    refetchInterval: 30_000,
  });
  const orders: IOrder[] = ordersData?.data || [];

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => updateOrderStatus(id, status),
    onSuccess: () => {
      toast.success('Order status updated');
      queryClient.invalidateQueries({ queryKey: ['chef-orders', restaurant?._id] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update status'),
  });

  const filtered = activeTab === 'all' ? orders : orders.filter(o => o.status === activeTab);

  const counts = STATUS_TABS.reduce<Record<string, number>>((acc, tab) => {
    acc[tab.value] = tab.value === 'all' ? orders.length : orders.filter(o => o.status === tab.value).length;
    return acc;
  }, {});

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-dark">Orders</h1>
          <p className="text-gray-500 mt-1">{restaurant?.name}</p>
        </div>
        <button
          onClick={() => queryClient.invalidateQueries({ queryKey: ['chef-orders'] })}
          className="flex items-center gap-2 text-gray-500 hover:text-primary transition-colors text-sm font-semibold px-4 py-2 rounded-xl hover:bg-gray-50 border border-gray-200"
        >
          <HiOutlineRefresh className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 flex-wrap mb-6">
        {STATUS_TABS.map(tab => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === tab.value
                ? 'bg-primary text-white shadow-md shadow-primary/20'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
            }`}
          >
            {tab.label}
            {counts[tab.value] > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${activeTab === tab.value ? 'bg-white/20' : tab.color}`}>
                {counts[tab.value]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
              <div className="flex gap-3">
                <div className="w-11 h-11 bg-gray-100 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-100 rounded w-40" />
                  <div className="h-3 bg-gray-100 rounded w-60" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && filtered.length === 0 && (
        <div className="bg-white rounded-3xl border border-gray-100 p-16 text-center shadow-sm">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <HiOutlineShoppingBag className="w-10 h-10 text-gray-300" />
          </div>
          <h3 className="text-xl font-bold text-dark mb-2">No orders here</h3>
          <p className="text-gray-500">
            {activeTab === 'all' ? "You haven't received any orders yet." : `No ${activeTab.replace('_', ' ')} orders.`}
          </p>
        </div>
      )}

      {/* Orders */}
      {!isLoading && filtered.length > 0 && (
        <div className="space-y-4">
          {filtered.map(order => (
            <OrderCard
              key={order._id}
              order={order}
              onStatusUpdate={(id, status) => statusMutation.mutate({ id, status })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
