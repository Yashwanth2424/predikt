import '@fontsource/grenze-gotisch/700.css';
import '@fontsource/outfit/500.css';
import '@fontsource/outfit/700.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/700.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { applyCardArt } from './art/scenes';
import './styles/base.css';
import './styles/cards.css';
import './styles/table.css';
import './styles/scores.css';

applyCardArt();
void document.fonts?.load("700 30px 'Grenze Gotisch'");

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
