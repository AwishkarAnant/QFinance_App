import api from './api';

export const transferService = {
  transfer: (payload) => api.post('/transfer', payload).then((r) => r.data),
};
