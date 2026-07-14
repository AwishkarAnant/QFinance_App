import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Paths that must never be perturbed with synthetic delay — real business
// flows (auth, money movement) should stay clean for correctness testing.
const CRITICAL_PATH_PATTERNS = [/\/auth\//, /\/transfer/, /\/login/, /\/register/];

function isCriticalRequest(config) {
  const url = config.url || '';
  const method = (config.method || 'get').toLowerCase();
  if (method !== 'get') return true; // never delay non-GET (POST/PUT/DELETE) requests
  return CRITICAL_PATH_PATTERNS.some((re) => re.test(url));
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hf_token') || sessionStorage.getItem('hf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  config.metadata = { requestStart: performance.now() };

  return config;
});

// ~5% of eligible non-critical GET requests get a small artificial delay
// injected before they fire, to vary load times and produce more realistic,
// less-uniform RUM/APM waterfall data.
api.interceptors.request.use((config) => {
  if (!isCriticalRequest(config) && Math.random() < 0.05) {
    const delayMs = 150 + Math.random() * 850;
    return new Promise((resolve) => {
      setTimeout(() => resolve(config), delayMs);
    });
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.config.metadata) {
      response.config.metadata.durationMs = performance.now() - response.config.metadata.requestStart;
    }
    return response;
  },
  (error) => {
    if (error.config?.metadata) {
      error.config.metadata.durationMs = performance.now() - error.config.metadata.requestStart;
    }
    if (error.response?.status === 401) {
      localStorage.removeItem('hf_token');
      localStorage.removeItem('hf_user');
      sessionStorage.removeItem('hf_token');
      sessionStorage.removeItem('hf_user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
