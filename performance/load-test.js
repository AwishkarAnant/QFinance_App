// k6 load test that drives realistic + synthetic APM/RUM traffic against the running stack.
// Install k6 (https://k6.io) then run:  k6 run performance/load-test.js
// Override target with:                 k6 run -e BASE_URL=http://your-host performance/load-test.js
import http from 'k6/http';
import { sleep, check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export const options = {
  scenarios: {
    steady_traffic: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 10 },
        { duration: '2m', target: 20 },
        { duration: '30s', target: 0 },
      ],
    },
  },
};

const SIMULATE_ENDPOINTS = [
  '/api/simulate/latency/fast',
  '/api/simulate/latency/medium',
  '/api/simulate/latency/slow',
  '/api/simulate/latency/random',
  '/api/simulate/cpu?durationMs=1000',
  '/api/simulate/memory?sizeMb=20&holdMs=2000',
  '/api/simulate/db?complexity=light',
  '/api/simulate/db?complexity=heavy',
  '/api/simulate/thread?count=10&durationMs=1000',
  '/api/simulate/external/upi',
  '/api/simulate/external/payment-gateway',
  '/api/simulate/external/sms',
];

const ERROR_ENDPOINTS = [
  '/api/simulate/error/404',
  '/api/simulate/error/500',
  '/api/simulate/error/timeout',
  '/api/simulate/error/npe',
];

export default function () {
  // 80% normal simulated business/API traffic, 20% deliberate error traffic
  const pool = Math.random() < 0.8 ? SIMULATE_ENDPOINTS : ERROR_ENDPOINTS;
  const path = pool[Math.floor(Math.random() * pool.length)];

  const res = http.get(`${BASE_URL}${path}`);
  check(res, { 'got a response': (r) => r.status !== 0 });

  sleep(Math.random() * 2 + 0.5);
}
