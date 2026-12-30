import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { LimiteDeErrores } from './components/ui/LimiteDeErrores';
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
    const ultima = Number(sessionStorage.getItem('recarga_por_version') || 0);
    if (Date.now() - ultima < 60_000) return;
    sessionStorage.setItem('recarga_por_version', String(Date.now()));
  } catch {
    return;
  }
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LimiteDeErrores>
      <App />
    </LimiteDeErrores>
  </React.StrictMode>,
);
