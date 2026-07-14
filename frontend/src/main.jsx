import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { initRum } from './utils/rum.js'

initRum();

window.addEventListener('error', (event) => {
  console.error('[RUM][ERROR] window.onerror', {
    message: event.message,
    source: event.filename,
    line: event.lineno,
    column: event.colno,
    stack: event.error?.stack ?? null,
  });
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[RUM][ERROR] unhandledrejection', {
    reason: event.reason?.message ?? String(event.reason),
    stack: event.reason?.stack ?? null,
  });
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
