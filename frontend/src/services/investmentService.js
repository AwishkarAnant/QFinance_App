import api from './api';

export const investmentService = {
  list: (type) => api.get('/investments', { params: { type } }).then((r) => r.data),
  calculate: (params) => api.get('/investments/calculate', { params }).then((r) => r.data),
  book: (payload) => api.post('/investments', payload).then((r) => r.data),
};
