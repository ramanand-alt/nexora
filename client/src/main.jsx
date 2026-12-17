
import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App.jsx';
import './index.css';
import { applyTheme } from './lib/theme.js';

applyTheme(localStorage.getItem('nexora_theme') || 'system');

// Register Nexora PWA Service Worker
const registerNexoraServiceWorker = () => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
        });

        console.log(
          'Nexora Service Worker registered successfully:',
          registration.scope
        );

        // Check for service worker updates
        registration.update();

      } catch (error) {
        console.error(
          'Nexora Service Worker registration failed:',
          error
        );
      }
    });
  }
};

// Render Nexora Application
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Initialize PWA
registerNexoraServiceWorker();
