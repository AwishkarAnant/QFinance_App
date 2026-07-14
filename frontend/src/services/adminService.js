import api from './api';

export const adminService = {
  summary: () => api.get('/admin/summary').then((r) => r.data),
  users: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  updateUserStatus: (id, status) => api.patch(`/admin/users/${id}/status`, null, { params: { status } }).then((r) => r.data),
  accounts: (params) => api.get('/admin/accounts', { params }).then((r) => r.data),
  transactions: (params) => api.get('/admin/transactions', { params }).then((r) => r.data),
  auditLogs: (params) => api.get('/admin/audit-logs', { params }).then((r) => r.data),
  loginHistory: (params) => api.get('/admin/login-history', { params }).then((r) => r.data),
};
