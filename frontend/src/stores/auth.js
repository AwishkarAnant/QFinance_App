import { defineStore } from 'pinia';
import { authService } from '../services/authService';

function readStoredUser() {
  const raw = localStorage.getItem('hf_user') || sessionStorage.getItem('hf_user');
  return raw ? JSON.parse(raw) : null;
}

function persist(store, token, userData) {
  store.setItem('hf_token', token);
  store.setItem('hf_user', JSON.stringify(userData));
}

function clearStorage() {
  localStorage.removeItem('hf_token');
  localStorage.removeItem('hf_user');
  sessionStorage.removeItem('hf_token');
  sessionStorage.removeItem('hf_user');
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: readStoredUser(),
    loading: true,
    initPromise: null,
  }),

  actions: {
    ensureInitialized() {
      if (!this.initPromise) {
        this.initPromise = this.init();
      }
      return this.initPromise;
    },

    async init() {
      const token = localStorage.getItem('hf_token') || sessionStorage.getItem('hf_token');
      if (!token) {
        this.loading = false;
        return;
      }
      try {
        this.user = await authService.me();
      } catch {
        this.user = null;
      } finally {
        this.loading = false;
      }
    },

    async login(email, password, rememberMe) {
      const data = await authService.login({ email, password, rememberMe });
      const store = rememberMe ? localStorage : sessionStorage;
      persist(store, data.token, data.user);
      this.user = data.user;
      return data.user;
    },

    async register(payload) {
      const data = await authService.register(payload);
      persist(sessionStorage, data.token, data.user);
      this.user = data.user;
      return data.user;
    },

    async logout() {
      try {
        await authService.logout();
      } catch {
        // token may already be invalid; clear local state regardless
      }
      clearStorage();
      this.user = null;
    },
  },
});
