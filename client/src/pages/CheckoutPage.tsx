import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getCart } from '../services/cartApi';
import { validatePromoCode } from '../services/userApi';
import { useAuthStore } from '../store/useAuthStore';
import {
  HiOutlineLocationMarker, HiOutlineCreditCard, HiCheckCircle,
  HiOutlineTag, HiOutlineX, HiLockClosed,
} from 'react-icons/hi';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

function PromoCodeSection({
  onApply, applied, discount, code, onRemove,
}: {
  onApply: (code: string, discount: number) => void;
  applied: boolean; discount: number; code: string; onRemove: () => void;
}) {
  const [input, setInput] = useState('');
  const promoMutation = useMutation({
    mutationFn: () => validatePromoCode(input.trim().toUpperCase()),
    onSuccess: (data: any) => {
      const promo = data?.data;
      if (!promo) { toast.error('Invalid promo code'); return; }
      const discountValue = promo.discountType === 'percentage'
        ? (promo.discountAmount / 100)
        : promo.discountAmount;
      onApply(input.trim().toUpperCase(), discountValue);
      toast.success(`Promo applied! Saving $${discountValue.toFixed(2)}`);
      setInput('');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Invalid or expired promo code'),
  });

  if (applied) {
    return (
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2">
          <HiCheckCircle className="w-5 h-5 text-green-500" />
          <span className="font-bold text-green-700 text-sm">{code}</span>
          <span className="text-green-600 text-sm">applied — saving ${discount.toFixed(2)}</span>
        </div>
        <button onClick={onRemove} className="text-green-500 hover:text-green-700 transition-colors">
          <HiOutlineX className="w-4 h-4" />
        </button>
      </motion.div>
    );
  }

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <HiOutlineTag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          value={input}
          onChange={(e: { target: HTMLInputElement }) => setInput(e.target.value)}
          onKeyDown={(e: { key: string }) => e.key === 'Enter' && input.trim() && promoMutation.mutate()}
          className="w-full pl-9 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm uppercase font-mono tracking-widest placeholder:normal-case placeholder:font-sans placeholder:tracking-normal"
          placeholder="Enter promo code"
        />
      </div>
      <button
        onClick={() => input.trim() && promoMutation.mutate()}
        disabled={!input.trim() || promoMutation.isPending}
        className="px-5 py-3 bg-dark text-white rounded-xl font-bold text-sm hover:bg-black transition-colors disabled:opacity-50"
      >
        {promoMutation.isPending ? '...' : 'Apply'}
      </button>
    </div>
  );
}

export default function CheckoutPage() {
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoApplied, setPromoApplied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({ queryKey: ['cart'], queryFn: getCart });

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
    </div>
  );

  const cart = data?.data;
  if (!cart || cart.items.length === 0) {
    return <div className="p-10 text-center text-gray-500 font-semibold">Your cart is empty</div>;
  }

  const finalTotal = Math.max(0, cart.total - promoDiscount);

  const deliveryAddress = user?.addresses?.find((a: any) => a.isDefault) || {
    street: '123 Main St', city: 'New York', state: 'NY', zipCode: '10001', country: 'USA',
  };

  const handlePlaceOrder = async () => {
    setIsProcessing(true);
    try {
      const orderResponse = await api.post('/orders', {
        restaurantId: cart.restaurant,
        deliveryAddress,
        paymentMethod: 'cod',
        isDelivery: true,
        promoCode: promoCode || undefined,
      });
      const orderId = orderResponse.data.data._id;
      toast.success('Order placed successfully!');
      navigate(`/order/${orderId}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-2 gap-12">
      {/* Left column */}
      <div>
        <h1 className="text-3xl font-bold text-dark mb-8">Checkout</h1>

        {/* Delivery address */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm mb-5">
          <div className="flex items-center mb-4">
            <div className="bg-primary/10 p-2.5 rounded-xl text-primary mr-3">
              <HiOutlineLocationMarker className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-dark">Delivery Address</h2>
          </div>
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
            <p className="font-semibold text-dark capitalize">{(deliveryAddress as any).label || 'Home'}</p>
            <p className="text-gray-500 text-sm mt-1">
              {(deliveryAddress as any).street}, {(deliveryAddress as any).city}, {(deliveryAddress as any).state} {(deliveryAddress as any).zipCode}
            </p>
          </div>
        </div>

        {/* Promo code */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm mb-5">
          <div className="flex items-center mb-4">
            <div className="bg-green-50 p-2.5 rounded-xl text-green-500 mr-3">
              <HiOutlineTag className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-dark">Promo Code</h2>
          </div>
          <PromoCodeSection
            onApply={(code, discount) => { setPromoCode(code); setPromoDiscount(discount); setPromoApplied(true); }}
            applied={promoApplied} discount={promoDiscount} code={promoCode}
            onRemove={() => { setPromoCode(''); setPromoDiscount(0); setPromoApplied(false); }}
          />
        </div>

        {/* Payment */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center mb-5">
            <div className="bg-dark text-white p-2.5 rounded-xl mr-3">
              <HiOutlineCreditCard className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-dark">Payment</h2>
          </div>

          {/* Mock card UI */}
          <div className="bg-gradient-to-br from-dark to-gray-700 rounded-2xl p-5 text-white mb-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-10 translate-x-10" />
            <div className="absolute bottom-0 left-0 w-28 h-28 bg-white/5 rounded-full translate-y-8 -translate-x-8" />
            <p className="text-xs text-gray-400 mb-3 font-medium tracking-widest uppercase">Card Number</p>
            <p className="text-xl font-mono tracking-widest mb-4">•••• •••• •••• 4242</p>
            <div className="flex justify-between items-end">
              <div>
                <p className="text-xs text-gray-400 mb-1 tracking-wider uppercase">Card Holder</p>
                <p className="font-semibold">{user?.name || 'Demo User'}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400 mb-1 tracking-wider uppercase">Expires</p>
                <p className="font-semibold">12/28</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-5">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Card Number</label>
              <input
                defaultValue="4242 4242 4242 4242"
                readOnly
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-mono bg-gray-50 text-gray-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Cardholder</label>
              <input
                defaultValue={user?.name || 'Demo User'}
                readOnly
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm bg-gray-50 text-gray-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Expiry</label>
              <input
                defaultValue="12/28"
                readOnly
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-mono bg-gray-50 text-gray-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">CVV</label>
              <input
                defaultValue="•••"
                readOnly
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-mono bg-gray-50 text-gray-500"
              />
            </div>
          </div>

          <button
            onClick={handlePlaceOrder}
            disabled={isProcessing}
            className="w-full bg-primary text-white py-4 rounded-xl font-bold hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-lg shadow-primary/20 text-lg flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <HiLockClosed className="w-5 h-5" />
                Pay ${finalTotal.toFixed(2)} — Place Order
              </>
            )}
          </button>
          <p className="text-center text-xs text-gray-400 mt-3 flex items-center justify-center gap-1">
            <HiLockClosed className="w-3 h-3" /> Secured & encrypted payment
          </p>
        </div>
      </div>

      {/* Right column — order summary */}
      <div>
        <div className="bg-gray-50 rounded-3xl p-8 sticky top-24 border border-gray-200">
          <h2 className="text-2xl font-bold text-dark mb-6">Order Summary</h2>

          <div className="space-y-3 mb-6">
            {cart.items.map((item: any) => (
              <div key={item._id} className="flex justify-between items-center gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-dark bg-white border border-gray-200 w-8 h-8 flex items-center justify-center rounded-lg text-xs flex-shrink-0">
                    {item.quantity}×
                  </span>
                  <span className="text-gray-600 font-medium text-sm">{item.menuItem?.name}</span>
                </div>
                <span className="font-bold text-dark text-sm whitespace-nowrap">${item.itemTotal.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-200 pt-4 space-y-2.5 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span className="font-medium text-dark">${cart.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Delivery Fee</span>
              <span className="font-medium text-dark">${cart.deliveryFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Taxes</span>
              <span className="font-medium text-dark">${cart.tax.toFixed(2)}</span>
            </div>
            <AnimatePresence>
              {promoApplied && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="flex justify-between text-green-600 font-semibold">
                  <span className="flex items-center gap-1">
                    <HiOutlineTag className="w-3.5 h-3.5" /> Promo ({promoCode})
                  </span>
                  <span>-${promoDiscount.toFixed(2)}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="border-t border-gray-300 mt-4 pt-4 flex justify-between items-center">
            <span className="text-xl font-bold text-dark">Total</span>
            <div className="text-right">
              {promoApplied && <p className="text-sm text-gray-400 line-through">${cart.total.toFixed(2)}</p>}
              <span className="text-3xl font-black text-primary">${finalTotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="mt-6 bg-blue-50 rounded-xl p-4 border border-blue-100">
            <p className="text-xs text-blue-600 font-semibold flex items-center gap-1.5">
              <HiCheckCircle className="w-4 h-4 text-blue-500" />
              Demo mode — order is placed immediately, no real charge
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
