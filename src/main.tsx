import '@fontsource/grenze-gotisch/latin-700.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/outfit/latin-700.css';
import '@fontsource/outfit/latin-ext-500.css';
import '@fontsource/outfit/latin-ext-700.css';
import '@fontsource/rubik/latin-500.css';
import '@fontsource/rubik/latin-700.css';
import '@fontsource/rubik/latin-ext-500.css';
import '@fontsource/rubik/latin-ext-700.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { applyCardArt } from './art/scenes';
import './styles/base.css';
import './styles/cards.css';
import './styles/table.css';
import './styles/scores.css';
import './styles/online.css';
import './styles/board.css';
import './styles/bidding.css';
import './styles/extras.css';

applyCardArt();
document.fonts?.load("700 30px 'Grenze Gotisch'", '7').catch(() => {});

// iPhones only show the pressed style when the page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true });

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
