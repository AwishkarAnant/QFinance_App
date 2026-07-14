import api from './api';

export const loanService = {
  list: () => api.get('/loans').then((r) => r.data),
  calculateEmi: (params) => api.get('/loans/calculate-emi', { params }).then((r) => r.data),
  apply: (payload) => api.post('/loans', payload).then((r) => r.data),
  foreclose: (id, fromAccountId) => api.post(`/loans/${id}/foreclose`, null, { params: { fromAccountId } }).then((r) => r.data),
};
