import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/index.css';
import { escucharInstalacion } from './offline/instalacion';

escucharInstalacion();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}

window.addEventListener('vite:preloadError', () => {
  try {
    if (sessionStorage.getItem('recarga_por_version')) return;
    sessionStorage.setItem('recarga_por_version', '1');
  } catch {
    return;
  }
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
