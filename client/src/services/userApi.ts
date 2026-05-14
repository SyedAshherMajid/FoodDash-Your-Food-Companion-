import api from './api';

export const getProfile = async () => {
  const response = await api.get('/users/profile');
  return response.data;
};

export const updateProfile = async (data: { name?: string; phone?: string; bio?: string; profilePicture?: string }) => {
  const response = await api.put('/users/profile', data);
  return response.data;
};

export const addAddress = async (data: {
  label: 'home' | 'work' | 'other';
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isDefault?: boolean;
}) => {
  const response = await api.post('/users/addresses', data);
  return response.data;
};

export const getAllUsers = async (params?: { page?: number; limit?: number; search?: string; role?: string }) => {
  const response = await api.get('/users', { params });
  return response.data;
};

export const adminUpdateUser = async (userId: string, data: { role?: string; isActive?: boolean }) => {
  const response = await api.put(`/users/${userId}`, data);
  return response.data;
};

export const validatePromoCode = async (code: string) => {
  const response = await api.post(`/promotions/validate/${code}`);
  return response.data;
};
