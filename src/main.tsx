import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

// "?old" opens the first GateOS app with its saved records. Links shared from a phone also go there.
const params = new URLSearchParams(location.search);
const old = params.has('old') || ['share_url', 'share_text', 'share_title'].some((name) => params.has(name));
const app: Promise<{ default: ComponentType }> = old ? import('./old/main') : import('./StudyApp');

void app.then(({ default: App }) => {
  createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
});

// Keep a copy of the app for use without internet. The first visit loads files before the copy exists, so add them now.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
      const files = performance.getEntriesByType('resource').map((f) => f.name.split('#')[0]).filter((f) => f.startsWith(location.origin));
      const cache = await caches.open('gate-os-pwa-v1');
      for (const f of new Set([new URL('./', location.href).href, ...files])) if (!(await cache.match(f))) await cache.add(f);
    } catch {
      // The app works without the offline copy.
    }
  });
}
