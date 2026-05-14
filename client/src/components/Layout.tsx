import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import Chatbot from './Chatbot';
import { useAuthStore } from '../store/useAuthStore';

export default function Layout() {
  const { user } = useAuthStore();
  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      <Navbar />
      <main className="flex-grow">
        <Outlet />
      </main>
      <Footer />
      {user?.role === 'customer' && <Chatbot />}
    </div>
  );
}
