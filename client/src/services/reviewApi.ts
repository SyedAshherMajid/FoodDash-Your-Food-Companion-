import api from './api';

export const getReviews = async (targetId: string) => {
  const response = await api.get(`/reviews/${targetId}`);
  return response.data;
};

export const createReview = async (data: { targetType: string; target: string; rating: number; comment: string }) => {
  const response = await api.post('/reviews', data);
  return response.data;
};

export const replyToReview = async (reviewId: string, reply: string) => {
  const response = await api.put(`/reviews/${reviewId}/reply`, { reply });
  return response.data;
};
