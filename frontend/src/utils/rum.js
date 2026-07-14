// Lightweight RUM (Real User Monitoring) visibility helper.
//
// This app is a test target for third-party browser monitoring agents
// (Dynatrace, Datadog, New Relic, Elastic, OTel Web, etc). Those agents
// auto-instrument the page — this helper doesn't replace them, it just
// surfaces the same PerformanceObserver signals to the console so the
// data is visible during demos and so any console-hooking custom agent
// has something to pick up.
export function initRum() {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;

  try {
    const navObserver = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        console.info('[RUM] navigation', {
          name: entry.name,
          type: entry.type,
          startTime: Math.round(entry.startTime),
          domContentLoaded: Math.round(entry.domContentLoadedEventEnd),
          loadEventEnd: Math.round(entry.loadEventEnd),
          duration: Math.round(entry.duration),
          transferSize: entry.transferSize,
        });
      });
    });
    navObserver.observe({ type: 'navigation', buffered: true });
  } catch {
    // navigation timing not supported in this environment
  }

  try {
    const resourceObserver = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        console.info('[RUM] resource', {
          name: entry.name,
          initiatorType: entry.initiatorType,
          startTime: Math.round(entry.startTime),
          duration: Math.round(entry.duration),
          transferSize: entry.transferSize,
        });
      });
    });
    resourceObserver.observe({ type: 'resource', buffered: true });
  } catch {
    // resource timing not supported in this environment
  }

  try {
    const lcpObserver = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        console.info('[RUM] largest-contentful-paint', {
          element: entry.element?.tagName ?? null,
          renderTime: Math.round(entry.renderTime || entry.loadTime),
          size: entry.size,
          url: entry.url || null,
        });
      });
    });
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {
    // LCP not supported in this environment
  }
}
