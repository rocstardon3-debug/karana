import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

/* Providers and the router live in App.tsx so there is exactly one of each. */
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

/* PWA: cache the app shell so lessons and vocabulary stay readable offline. */
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* Offline support is an enhancement; never block the app on it. */
    });
  });
}
