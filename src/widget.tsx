import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { WidgetApp } from './WidgetApp';
import './styles.css';

createRoot(document.getElementById('widget-root')!).render(
  <StrictMode>
    <WidgetApp />
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // The compact widget remains usable without offline caching.
    });
  });
}
