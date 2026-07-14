import api from './api';

export const accountService = {
  list: () => api.get('/accounts').then((r) => r.data),
  get: (id) => api.get(`/accounts/${id}`).then((r) => r.data),
};
