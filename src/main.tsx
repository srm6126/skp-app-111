import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    deferredPrompt?: BeforeInstallPromptEvent | null;
  }
}

const PWA_INSTALLED_KEY = 'skp_pwa_installed';

if (typeof window !== 'undefined') {
  window.deferredPrompt = null;

  // Capture native browser install prompt at app startup before React mounts
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    window.deferredPrompt = event as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event('skp:beforeinstallprompt'));
  });

  // Track successful installation globally
  window.addEventListener('appinstalled', () => {
    window.deferredPrompt = null;
    try {
      window.localStorage.setItem(PWA_INSTALLED_KEY, '1');
    } catch {
      // Ignore storage failures
    }
    window.dispatchEvent(new Event('skp:appinstalled'));
  });

  // Register service worker (/public/sw.js) for real installability & offline caching
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        // Silently ignore in unsupported/non-HTTPS contexts
      });
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
