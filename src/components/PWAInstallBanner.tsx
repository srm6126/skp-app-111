import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

const INSTALL_BANNER_SEEN_KEY = 'skp_install_banner_seen';

/**
 * First-visit top install popup banner.
 * - Shows once on first visit (persisted in localStorage) unless already installed.
 * - "Install Now" triggers the real browser beforeinstallprompt via window.deferredPrompt.
 * - Auto-dismisses after 2–5 seconds (controlled by Admin Section 5 setting).
 */
export const PWAInstallBanner: React.FC = () => {
  const { settings, toast } = useAdmin();
  const { isInstalled, isIOS, isHttps, install } = usePWAInstall();
  const [visible, setVisible] = useState(false);

  const enabled = settings.install.enableInstallBanner;
  const dismissMs = Math.min(5, Math.max(2, settings.install.autoDismissSeconds || 4)) * 1000;

  useEffect(() => {
    if (!enabled || isInstalled) {
      setVisible(false);
      return;
    }
    try {
      if (window.localStorage.getItem(INSTALL_BANNER_SEEN_KEY) === '1') {
        return;
      }
      window.localStorage.setItem(INSTALL_BANNER_SEEN_KEY, '1');
    } catch {
      // Proceed even if storage is unavailable
    }

    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), dismissMs);
    return () => window.clearTimeout(timer);
  }, [enabled, isInstalled, dismissMs]);

  if (!visible || isInstalled) return null;

  const handleInstallNow = async () => {
    const result = await install();
    if (result === 'accepted') {
      setVisible(false);
      toast('SKP App installed!', 'success');
    } else if (result === 'dismissed') {
      setVisible(false);
    } else {
      setVisible(false);
      if (isIOS) {
        toast('Tap Share → Add to Home Screen in Safari to install SKP.', 'info');
      } else {
        toast(
          isHttps
            ? 'Open in Chrome to install SKP App.'
            : 'Open this site in Chrome (HTTPS) to install.',
          'info',
        );
      }
    }
  };

  return (
    <div className="fixed inset-x-0 top-10 z-40 mx-auto max-w-md px-3">
      <div className="flex items-center gap-3 rounded-2xl border border-violet-200 bg-white/95 p-3 shadow-lg backdrop-blur-md dark:border-violet-800/70 dark:bg-slate-900/95">
        <img
          src="/pwa-192x192.png"
          alt="SKP"
          className="h-10 w-10 shrink-0 rounded-xl object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
            {settings.install.titleText || 'Install SKP App'}
          </div>
          <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
            {settings.install.subtitleText || 'Fast standalone experience on your phone'}
          </div>
        </div>
        <button
          type="button"
          onClick={handleInstallNow}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Install Now
        </button>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Close install banner"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
