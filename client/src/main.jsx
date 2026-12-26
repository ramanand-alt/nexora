
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import App from './App.jsx';
import PortfolioRoutes from './components/portfolio/PortfolioRoutes.jsx';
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

function getPortfolioSlug() {
  const host = window.location.hostname;
  const parts = host.split('.');
  const isLocalhost = host.endsWith('.localhost');
  const isSubdomain =
    parts.length > 2 &&
    parts[0] !== 'www' &&
    parts[0] !== 'api';
  if (!isSubdomain && !isLocalhost) return null;

  const reserved = new Set([
    'www', 'api', 'admin', 'app', 'dashboard', 'mail', 'ftp',
  ]);
  const slug = parts[0];
  return reserved.has(slug) ? null : slug;
}

const portfolioSlug = getPortfolioSlug();
const root = ReactDOM.createRoot(document.getElementById('root'));

if (portfolioSlug) {
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <PortfolioRoutes slug={portfolioSlug} basePath="" />
      </BrowserRouter>
    </React.StrictMode>
  );
} else {
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

// Initialize PWA
registerNexoraServiceWorker();
