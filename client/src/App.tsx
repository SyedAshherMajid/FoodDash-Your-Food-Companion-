import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import { useAuthStore } from './store/useAuthStore';
import api from './services/api';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import RestaurantsPage from './pages/RestaurantsPage';
import RestaurantPage from './pages/RestaurantPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import OrderHistoryPage from './pages/OrderHistoryPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';
import CustomerDashboardPage from './pages/CustomerDashboardPage';

// Chef pages
import ChefDashboardPage from './pages/chef/ChefDashboardPage';
import ChefOrdersPage from './pages/chef/ChefOrdersPage';
import ChefMenuPage from './pages/chef/ChefMenuPage';
import ChefReviewsPage from './pages/chef/ChefReviewsPage';
import ChefWalletPage from './pages/chef/ChefWalletPage';
import ChefRestaurantPage from './pages/chef/ChefRestaurantPage';

// Admin pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AuthInitializer() {
  const { setUser, setLoading } = useAuthStore();

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setLoading(false);
      return;
    }
    api.get('/users/profile')
      .then((res: any) => setUser(res.data.data))
      .catch(() => {
        // Token invalid — try refresh via cookie
        api.post('/auth/refresh')
          .then((res: any) => {
            localStorage.setItem('accessToken', res.data.data.accessToken);
            return api.get('/users/profile');
          })
          .then((res: any) => setUser(res.data.data))
          .catch(() => {
            localStorage.removeItem('accessToken');
            setLoading(false);
          });
      });
  }, [setUser, setLoading]);

  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthInitializer />
        <Toaster position="top-right" richColors />
        <Routes>
          <Route element={<Layout />}>
            {/* Public routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/restaurants" element={<RestaurantsPage />} />
            <Route path="/restaurants/:id" element={<RestaurantPage />} />

            {/* Customer routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order/:id" element={<OrderTrackingPage />} />
              <Route path="/orders" element={<OrderHistoryPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/dashboard" element={<CustomerDashboardPage />} />
            </Route>

            {/* Chef routes */}
            <Route element={<RoleRoute allowedRoles={['chef']} />}>
              <Route path="/chef" element={<ChefDashboardPage />} />
              <Route path="/chef/restaurant" element={<ChefRestaurantPage />} />
              <Route path="/chef/orders" element={<ChefOrdersPage />} />
              <Route path="/chef/menu" element={<ChefMenuPage />} />
              <Route path="/chef/reviews" element={<ChefReviewsPage />} />
              <Route path="/chef/wallet" element={<ChefWalletPage />} />
            </Route>

            {/* Admin routes */}
            <Route element={<RoleRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
