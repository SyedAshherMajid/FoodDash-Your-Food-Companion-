import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useQuery } from '@tanstack/react-query';
import { getCart } from '../services/cartApi';
import {
  HiOutlineShoppingBag, HiOutlineUser, HiMenu, HiX,
  HiOutlineLogout, HiOutlineChartBar, HiOutlineCog,
  HiOutlineShoppingCart, HiOutlineOfficeBuilding,
} from 'react-icons/hi';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { toast } from 'sonner';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const { data: cartData } = useQuery({
    queryKey: ['cart'],
    queryFn: getCart,
    enabled: isAuthenticated && user?.role === 'customer',
  });
  const cartCount = cartData?.data?.items?.reduce((s: number, i: any) => s + i.quantity, 0) || 0;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    logout();
    navigate('/');
    toast.success('Logged out successfully');
    setIsUserMenuOpen(false);
  };

  const chefLinks = [
    { name: 'Dashboard', path: '/chef' },
    { name: 'Restaurant', path: '/chef/restaurant' },
    { name: 'Orders', path: '/chef/orders' },
    { name: 'Menu', path: '/chef/menu' },
    { name: 'Reviews', path: '/chef/reviews' },
    { name: 'Wallet', path: '/chef/wallet' },
  ];

  const adminLinks = [
    { name: 'Dashboard', path: '/admin' },
    { name: 'Users', path: '/admin/users' },
  ];

  const customerLinks = [
    { name: 'Restaurants', path: '/restaurants' },
    { name: 'My Orders', path: '/orders' },
    { name: 'Dashboard', path: '/dashboard' },
  ];

  const roleLinks = user?.role === 'chef' ? chefLinks : user?.role === 'admin' ? adminLinks : customerLinks;

  return (
    <nav className="bg-white sticky top-0 z-50 border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-18 py-3">
          {/* Logo */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 flex-shrink-0">
              <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center text-white font-black text-lg shadow-lg shadow-primary/30">
                FD
              </div>
              <span className="text-xl font-extrabold text-dark tracking-tight">FoodDash</span>
            </Link>

            {/* Desktop nav links */}
            <div className="hidden md:flex items-center gap-1">
              {!user && (
                <Link to="/restaurants" className="px-3 py-2 text-gray-600 hover:text-primary font-semibold transition-colors rounded-lg hover:bg-primary/5 text-sm">
                  Restaurants
                </Link>
              )}
              {user && roleLinks.map((link) => (
                <Link key={link.path} to={link.path}
                  className="px-3 py-2 text-gray-600 hover:text-primary font-semibold transition-colors rounded-lg hover:bg-primary/5 text-sm">
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {!user ? (
              <div className="hidden md:flex items-center gap-3">
                <Link to="/login" className="text-dark font-bold hover:text-primary transition-colors text-sm">Log In</Link>
                <Link to="/register" className="bg-primary text-white px-5 py-2.5 rounded-xl font-bold hover:bg-primary/90 transition-all shadow-md shadow-primary/20 text-sm">
                  Sign Up
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {/* Cart icon for customers */}
                {user.role === 'customer' && (
                  <Link to="/cart" className="relative p-2.5 text-gray-600 hover:text-primary transition-colors rounded-xl hover:bg-primary/5">
                    <HiOutlineShoppingBag className="w-6 h-6" />
                    {cartCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 bg-primary text-white text-xs font-black w-5 h-5 rounded-full flex items-center justify-center shadow-sm">
                        {cartCount > 9 ? '9+' : cartCount}
                      </span>
                    )}
                  </Link>
                )}

                {/* User avatar + dropdown */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setIsUserMenuOpen((v) => !v)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center border-2 border-primary/20 overflow-hidden flex-shrink-0">
                      {user.profilePicture ? (
                        <img src={user.profilePicture} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <HiOutlineUser className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <div className="hidden lg:block text-left">
                      <p className="text-sm font-bold text-dark leading-none">{user.name?.split(' ')[0]}</p>
                      <p className="text-xs text-gray-400 capitalize leading-none mt-0.5">{user.role}</p>
                    </div>
                  </button>

                  <AnimatePresence>
                    {isUserMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -5 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -5 }}
                        transition={{ duration: 0.1 }}
                        className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-200/60 py-2 overflow-hidden"
                      >
                        <div className="px-4 py-2.5 border-b border-gray-100 mb-1">
                          <p className="font-bold text-dark text-sm">{user.name}</p>
                          <p className="text-xs text-gray-400">{user.email}</p>
                        </div>

                        {user.role === 'customer' && (
                          <>
                            <Link to="/dashboard" onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                              <HiOutlineChartBar className="w-4 h-4" /> My Dashboard
                            </Link>
                            <Link to="/profile" onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                              <HiOutlineUser className="w-4 h-4" /> My Profile
                            </Link>
                            <Link to="/orders" onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                              <HiOutlineShoppingCart className="w-4 h-4" /> My Orders
                            </Link>
                          </>
                        )}
                        {user.role === 'chef' && (
                          <>
                            <Link to="/chef" onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                              <HiOutlineChartBar className="w-4 h-4" /> Dashboard
                            </Link>
                            <Link to="/chef/restaurant" onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                              <HiOutlineOfficeBuilding className="w-4 h-4" /> My Restaurant
                            </Link>
                          </>
                        )}
                        {user.role === 'admin' && (
                          <Link to="/admin" onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                            <HiOutlineCog className="w-4 h-4" /> Admin Panel
                          </Link>
                        )}
                        <div className="border-t border-gray-100 mt-1 pt-1">
                          <button onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors">
                            <HiOutlineLogout className="w-4 h-4" /> Log Out
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-gray-600 hover:text-dark focus:outline-none rounded-xl hover:bg-gray-100"
            >
              {isMobileMenuOpen ? <HiX className="h-6 w-6" /> : <HiMenu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-gray-100 bg-white"
          >
            <div className="px-4 pt-3 pb-6 space-y-1">
              {!user ? (
                <>
                  <Link to="/restaurants" onClick={() => setIsMobileMenuOpen(false)}
                    className="block px-3 py-3 rounded-xl text-base font-semibold text-gray-700 hover:text-primary hover:bg-primary/5">
                    Restaurants
                  </Link>
                  <div className="pt-3 flex flex-col gap-2">
                    <Link to="/login" onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full text-center py-3 rounded-xl border border-gray-200 text-dark font-bold">Log In</Link>
                    <Link to="/register" onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full text-center py-3 rounded-xl bg-primary text-white font-bold">Sign Up</Link>
                  </div>
                </>
              ) : (
                <>
                  {roleLinks.map((link) => (
                    <Link key={link.path} to={link.path} onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-3 py-3 rounded-xl text-base font-semibold text-gray-700 hover:text-primary hover:bg-primary/5">
                      {link.name}
                    </Link>
                  ))}
                  <div className="border-t border-gray-100 mt-3 pt-3">
                    <button onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-3 rounded-xl text-base font-semibold text-red-600 hover:bg-red-50">
                      <HiOutlineLogout className="w-5 h-5" /> Log Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
