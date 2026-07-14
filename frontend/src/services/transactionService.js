import api from './api';

export const transactionService = {
  list: (params) => api.get('/transactions', { params }).then((r) => r.data),
  exportUrl: (format, params = {}) => {
    const query = new URLSearchParams({ format, ...params }).toString();
    return `/api/transactions/export?${query}`;
  },
};
