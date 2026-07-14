import api from './api';

export const profileService = {
  update: (payload) => api.put('/profile', payload).then((r) => r.data),
  uploadPhoto: (file) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/profile/photo', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
  },
  changePassword: (payload) => api.post('/profile/change-password', payload).then((r) => r.data),
};
