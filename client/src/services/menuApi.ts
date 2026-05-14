import api from './api';

export const getMenuItems = async (restaurantId: string) => {
  const response = await api.get(`/restaurants/${restaurantId}/menu`);
  return response.data;
};

export const createMenuItem = async (restaurantId: string, data: any) => {
  const response = await api.post(`/restaurants/${restaurantId}/menu`, data);
  return response.data;
};

export const updateMenuItem = async (restaurantId: string, itemId: string, data: any) => {
  const response = await api.put(`/restaurants/${restaurantId}/menu/${itemId}`, data);
  return response.data;
};

export const deleteMenuItem = async (restaurantId: string, itemId: string) => {
  const response = await api.delete(`/restaurants/${restaurantId}/menu/${itemId}`);
  return response.data;
};
