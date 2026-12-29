import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWA_INSTALLED_KEY = 'skp_pwa_installed';

function checkIsInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  if (isStandalone) return true;
  try {
    return window.localStorage.getItem(PWA_INSTALLED_KEY) === '1';
  } catch {
    return false;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.deferredPrompt || null : null,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsInstalled());
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [isHttps, setIsHttps] = useState<boolean>(true);

  useEffect(() => {
    setIsInstalled(checkIsInstalled());

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIOS(iosDevice);

    const secure =
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    setIsHttps(secure);

    const syncPrompt = () => {
      setDeferredPrompt(window.deferredPrompt || null);
    };

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      window.deferredPrompt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(window.deferredPrompt);
    };

    const onInstalled = () => {
      window.deferredPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
      try {
        window.localStorage.setItem(PWA_INSTALLED_KEY, '1');
      } catch {
        // Ignore storage failures
      }
    };

    // Sync in case the event already fired before this hook mounted
    syncPrompt();

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('skp:beforeinstallprompt', syncPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('skp:appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('skp:beforeinstallprompt', syncPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('skp:appinstalled', onInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = window.deferredPrompt || deferredPrompt;
    if (!promptEvent) return 'unavailable';

    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      window.deferredPrompt = null;
      setDeferredPrompt(null);

      if (outcome === 'accepted') {
        setIsInstalled(true);
        try {
          window.localStorage.setItem(PWA_INSTALLED_KEY, '1');
        } catch {
          // Ignore storage failures
        }
        window.dispatchEvent(new Event('skp:appinstalled'));
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt || (typeof window !== 'undefined' && window.deferredPrompt)),
    isInstalled,
    isIOS,
    isHttps,
    install,
  };
}
