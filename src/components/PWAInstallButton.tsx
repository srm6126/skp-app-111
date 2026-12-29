import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
  label?: string;
  alwaysShowGuide?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  className = '',
  label = 'Install SKP App',
  alwaysShowGuide = false,
}) => {
  const { isInstallable, isInstalled, isIOS, isHttps, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    const result = await install();
    if (result === 'unavailable') {
      setShowGuide(true);
    }
  };

  if (!isInstallable && !isIOS && !alwaysShowGuide) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          className ||
          'inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 cursor-pointer'
        }
      >
        <Download className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {isIOS ? 'Install SKP on iPhone / iPad' : 'Install SKP App'}
            </h3>
            <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isIOS ? (
                <>
                  <p className="font-semibold text-violet-700 dark:text-violet-300">
                    Tap Share → Add to Home Screen
                  </p>
                  <p>1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</p>
                  <p>2. Scroll down and select <strong>Add to Home Screen</strong>.</p>
                  <p>3. Tap <strong>Add</strong> to install SKP.</p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-amber-700 dark:text-amber-300">
                    {isHttps
                      ? 'Open in Chrome to install'
                      : 'Open this site in Chrome (HTTPS) to install'}
                  </p>
                  <p>1. Open this link directly in Google Chrome over HTTPS.</p>
                  <p>2. Tap the <strong>⋮ (Menu)</strong> button at top-right.</p>
                  <p>3. Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
