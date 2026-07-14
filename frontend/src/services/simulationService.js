import api from './api';

// All endpoints are GET, public, and live under /api/simulate.
// This service intentionally lets error responses reject the promise —
// callers (Performance Lab) capture status/timing from the rejection too.
export const simulationService = {
  latency: (variant = 'fast') => api.get(`/simulate/latency/${variant}`).then((r) => r.data),

  cpu: (durationMs = 2000) =>
    api.get('/simulate/cpu', { params: { durationMs } }).then((r) => r.data),

  memory: (sizeMb = 50, holdMs = 5000) =>
    api.get('/simulate/memory', { params: { sizeMb, holdMs } }).then((r) => r.data),

  db: (complexity = 'light') =>
    api.get('/simulate/db', { params: { complexity } }).then((r) => r.data),

  thread: (count = 20, durationMs = 3000) =>
    api.get('/simulate/thread', { params: { count, durationMs } }).then((r) => r.data),

  error: (type = '500') => api.get(`/simulate/error/${type}`).then((r) => r.data),

  external: (service = 'upi') => api.get(`/simulate/external/${service}`).then((r) => r.data),
};

export const LATENCY_VARIANTS = ['fast', 'medium', 'slow', 'very-slow', 'random'];
export const ERROR_TYPES = ['400', '401', '403', '404', '500', 'timeout', 'npe', 'sql', 'illegal-state', 'business'];
export const EXTERNAL_SERVICES = ['upi', 'payment-gateway', 'sms', 'email', 'credit-bureau'];
export const DB_COMPLEXITIES = ['light', 'heavy'];
