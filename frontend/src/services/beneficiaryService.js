import api from './api';

export const beneficiaryService = {
  list: (search) => api.get('/beneficiaries', { params: { search } }).then((r) => r.data),
  add: (payload) => api.post('/beneficiaries', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/beneficiaries/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/beneficiaries/${id}`).then((r) => r.data),
  toggleFavorite: (id) => api.patch(`/beneficiaries/${id}/favorite`).then((r) => r.data),
};
