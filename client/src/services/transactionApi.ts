import api from './api';

export const getMyTransactions = async () => {
  const response = await api.get('/transactions/my-transactions');
  return response.data;
};

export const requestWithdrawal = async (data: { amount: number; bankAccount: string }) => {
  const response = await api.post('/transactions/withdraw', data);
  return response.data;
};
