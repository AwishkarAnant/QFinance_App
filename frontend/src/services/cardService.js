import api from './api';

export const cardService = {
  list: () => api.get('/cards').then((r) => r.data),
  transactions: (cardId) => api.get(`/cards/${cardId}/transactions`).then((r) => r.data),
  payBill: (cardId, payload) => api.post(`/cards/${cardId}/pay`, payload).then((r) => r.data),
};
