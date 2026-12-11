import '@applemusic-like-lyrics/core/style.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './lib/platform';
import './hooks/useInstallPrompt';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Service worker solo en la versión publicada (en desarrollo estorbaría a la recarga automática).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
