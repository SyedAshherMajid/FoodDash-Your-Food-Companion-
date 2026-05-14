import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/useAuthStore';
import { getProfile, updateProfile, addAddress } from '../services/userApi';
import { logoutFn } from '../services/authApi';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineUser, HiOutlineMail, HiOutlinePhone, HiOutlinePencil,
  HiOutlineLogout, HiOutlineLocationMarker, HiOutlinePlus,
  HiOutlineX, HiOutlineCheck, HiOutlineHome, HiOutlineBriefcase,
  HiOutlineCheckCircle,
} from 'react-icons/hi';
import type { IAddress } from '@shared/types';

type AddressLabel = 'home' | 'work' | 'other';

const LABEL_ICONS: Record<AddressLabel, typeof HiOutlineHome> = {
  home: HiOutlineHome,
  work: HiOutlineBriefcase,
  other: HiOutlineLocationMarker,
};

const LABEL_COLORS: Record<AddressLabel, string> = {
  home: 'bg-blue-100 text-blue-600',
  work: 'bg-purple-100 text-purple-600',
  other: 'bg-gray-100 text-gray-600',
};

function EditProfileModal({ user, onClose }: { user: any; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { setUser } = useAuthStore();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', bio: user?.bio || '' });

  const updateMutation = useMutation({
    mutationFn: () => updateProfile(form),
    onSuccess: (data: any) => {
      toast.success('Profile updated!');
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      setUser(data.data);
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update profile'),
  });

  const handleChange = (e: { target: HTMLInputElement | HTMLTextAreaElement }) => {
    const { name, value } = e.target as HTMLInputElement;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md"
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-dark">Edit Profile</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <HiOutlineX className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Full Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50"
              placeholder="Your full name"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Phone Number</label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50"
              placeholder="+1 (555) 000-0000"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Bio <span className="text-gray-400 font-normal">(optional)</span></label>
            <textarea
              name="bio"
              value={form.bio}
              onChange={handleChange}
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50 resize-none"
              placeholder="Tell us a bit about yourself..."
            />
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button
              onClick={() => updateMutation.mutate()}
              disabled={updateMutation.isPending || !form.name.trim()}
              className="flex-1 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors disabled:opacity-60 shadow-lg shadow-primary/20"
            >
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function AddAddressModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{
    label: AddressLabel; street: string; city: string;
    state: string; zipCode: string; country: string; isDefault: boolean;
  }>({ label: 'home', street: '', city: '', state: '', zipCode: '', country: '', isDefault: false });

  const addMutation = useMutation({
    mutationFn: () => addAddress(form),
    onSuccess: () => {
      toast.success('Address added!');
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to add address'),
  });

  const handleChange = (e: { target: HTMLInputElement | HTMLSelectElement }) => {
    const { name, value } = e.target as HTMLInputElement;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const isValid = form.street && form.city && form.state && form.zipCode && form.country;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
          <h2 className="text-xl font-bold text-dark">Add New Address</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <HiOutlineX className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Label</label>
            <div className="flex gap-2">
              {(['home', 'work', 'other'] as AddressLabel[]).map(label => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, label }))}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all ${
                    form.label === label
                      ? 'bg-primary text-white shadow-md shadow-primary/20'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Street Address</label>
            <input name="street" value={form.street} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50" placeholder="123 Main Street" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-dark mb-1.5">City</label>
              <input name="city" value={form.city} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50" placeholder="New York" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-dark mb-1.5">State</label>
              <input name="state" value={form.state} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50" placeholder="NY" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-dark mb-1.5">Zip Code</label>
              <input name="zipCode" value={form.zipCode} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50" placeholder="10001" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-dark mb-1.5">Country</label>
              <input name="country" value={form.country} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50" placeholder="USA" />
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer select-none">
            <div
              onClick={() => setForm(prev => ({ ...prev, isDefault: !prev.isDefault }))}
              className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${form.isDefault ? 'bg-primary border-primary' : 'border-gray-300'}`}
            >
              {form.isDefault && <HiOutlineCheck className="w-3.5 h-3.5 text-white" />}
            </div>
            <span className="text-sm font-medium text-dark">Set as default address</span>
          </label>

          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button
              onClick={() => addMutation.mutate()}
              disabled={!isValid || addMutation.isPending}
              className="flex-1 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors disabled:opacity-60 shadow-lg shadow-primary/20"
            >
              {addMutation.isPending ? 'Adding...' : 'Add Address'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const navigate = useNavigate();
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showAddAddress, setShowAddAddress] = useState(false);

  const { data } = useQuery({
    queryKey: ['profile'],
    queryFn: getProfile,
  });

  useEffect(() => {
    if (data?.data) setUser(data.data);
  }, [data, setUser]);

  const profileUser = data?.data || user;

  const logoutMutation = useMutation({
    mutationFn: logoutFn,
    onSuccess: () => {
      localStorage.removeItem('accessToken');
      setUser(null);
      toast.success('Logged out successfully');
      navigate('/login');
    },
  });

  const roleColors: Record<string, string> = {
    customer: 'bg-blue-100 text-blue-700',
    chef: 'bg-orange-100 text-orange-700',
    admin: 'bg-purple-100 text-purple-700',
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-dark mb-8">My Profile</h1>

      {/* Profile card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden mb-6"
      >
        {/* Hero */}
        <div className="bg-gradient-to-r from-primary to-orange-500 p-8 relative">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm border-2 border-white/40 flex-shrink-0 overflow-hidden shadow-xl">
              {profileUser?.profilePicture
                ? <img src={profileUser.profilePicture} alt={profileUser.name} className="w-full h-full object-cover" />
                : <span className="text-4xl font-black text-white">{profileUser?.name?.charAt(0)?.toUpperCase()}</span>
              }
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-bold text-white truncate">{profileUser?.name}</h2>
              <p className="text-white/70 text-sm mt-0.5">{profileUser?.email}</p>
              <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold capitalize ${roleColors[profileUser?.role || 'customer']}`}>
                {profileUser?.role}
              </span>
            </div>
          </div>
          <button
            onClick={() => setShowEditProfile(true)}
            className="absolute top-5 right-5 w-9 h-9 bg-white/20 hover:bg-white/30 rounded-xl flex items-center justify-center text-white transition-colors backdrop-blur-sm"
          >
            <HiOutlinePencil className="w-4 h-4" />
          </button>
        </div>

        {/* Info */}
        <div className="p-6 space-y-3">
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <HiOutlineUser className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Full Name</p>
              <p className="font-bold text-dark mt-0.5">{profileUser?.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
              <HiOutlineMail className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Email</p>
              <p className="font-bold text-dark mt-0.5">{profileUser?.email}</p>
            </div>
          </div>

          {profileUser?.phone && (
            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
              <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center flex-shrink-0">
                <HiOutlinePhone className="w-5 h-5 text-green-500" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Phone</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="font-bold text-dark">{profileUser.phone}</p>
                  {profileUser.phoneVerified && (
                    <span className="flex items-center gap-1 text-xs text-green-600 font-semibold">
                      <HiOutlineCheckCircle className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {profileUser?.bio && (
            <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-2xl">
              <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                <HiOutlineUser className="w-5 h-5 text-orange-400" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Bio</p>
                <p className="text-dark mt-0.5 text-sm leading-relaxed">{profileUser.bio}</p>
              </div>
            </div>
          )}

          {!profileUser?.phone && !profileUser?.bio && (
            <button
              onClick={() => setShowEditProfile(true)}
              className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-200 rounded-2xl text-gray-400 hover:border-primary hover:text-primary transition-colors text-sm font-semibold"
            >
              <HiOutlinePencil className="w-4 h-4" />
              Complete your profile
            </button>
          )}
        </div>
      </motion.div>

      {/* Addresses */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden mb-6"
      >
        <div className="p-6 border-b border-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <HiOutlineLocationMarker className="w-5 h-5 text-gray-400" />
            <h3 className="font-bold text-dark text-lg">Saved Addresses</h3>
          </div>
          <button
            onClick={() => setShowAddAddress(true)}
            className="flex items-center gap-1.5 text-primary font-semibold text-sm hover:bg-primary/5 px-3 py-2 rounded-xl transition-colors"
          >
            <HiOutlinePlus className="w-4 h-4" />
            Add New
          </button>
        </div>

        <div className="p-6">
          {!profileUser?.addresses?.length ? (
            <button
              onClick={() => setShowAddAddress(true)}
              className="w-full flex flex-col items-center justify-center gap-3 py-8 border-2 border-dashed border-gray-200 rounded-2xl text-gray-400 hover:border-primary hover:text-primary transition-colors group"
            >
              <HiOutlineLocationMarker className="w-8 h-8 group-hover:scale-110 transition-transform" />
              <div className="text-center">
                <p className="font-semibold">No addresses saved</p>
                <p className="text-xs mt-0.5">Add your first delivery address</p>
              </div>
            </button>
          ) : (
            <div className="space-y-3">
              {profileUser.addresses.map((addr: IAddress, i: number) => {
                const label = addr.label as AddressLabel;
                const Icon = LABEL_ICONS[label] || HiOutlineLocationMarker;
                return (
                  <div key={i} className="flex items-start gap-4 p-4 bg-gray-50 rounded-2xl hover:bg-gray-100/50 transition-colors">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${LABEL_COLORS[label] || 'bg-gray-100 text-gray-600'}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-dark capitalize text-sm">{addr.label}</span>
                        {addr.isDefault && (
                          <span className="text-xs bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full">Default</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5 truncate">
                        {addr.street}, {addr.city}, {addr.state} {addr.zipCode}
                      </p>
                      <p className="text-xs text-gray-400">{addr.country}</p>
                    </div>
                  </div>
                );
              })}
              <button
                onClick={() => setShowAddAddress(true)}
                className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-200 rounded-2xl text-gray-400 hover:border-primary hover:text-primary transition-colors text-sm font-semibold"
              >
                <HiOutlinePlus className="w-4 h-4" />
                Add another address
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Logout */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6"
      >
        <button
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className="flex items-center gap-3 text-red-500 font-bold hover:bg-red-50 px-5 py-3 rounded-2xl transition-colors w-full"
        >
          <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <HiOutlineLogout className="w-5 h-5" />
          </div>
          <span>{logoutMutation.isPending ? 'Logging out...' : 'Log Out'}</span>
        </button>
      </motion.div>

      <AnimatePresence>
        {showEditProfile && <EditProfileModal user={profileUser} onClose={() => setShowEditProfile(false)} />}
        {showAddAddress && <AddAddressModal onClose={() => setShowAddAddress(false)} />}
      </AnimatePresence>
    </div>
  );
}
