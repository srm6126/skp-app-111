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
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          className ||
          'inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 cursor-pointer'
        }
      >
        <Download className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>
    );
  }

  if (isIOS || alwaysShowGuide) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            className ||
            'inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300 cursor-pointer'
          }
        >
          <Download className="h-3.5 w-3.5" />
          <span>{label}</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {isIOS ? 'iPhone/iPad-এ SKP ইনস্টল করুন' : 'Android-এ SKP অ্যাপ ইনস্টল করুন'}
              </h3>
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {isIOS ? (
                  <>
                    <p>১. Safari-র নিচের <strong>Share</strong> আইকনে ট্যাপ করুন।</p>
                    <p>২. নিচে স্ক্রোল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।</p>
                    <p>৩. উপরে <strong>Add</strong> চাপলেই SKP অ্যাপ হোম স্ক্রিনে যুক্ত হবে।</p>
                  </>
                ) : (
                  <>
                    <p>১. Chrome ব্রাউজারে এই লিংকটি সরাসরি খুলুন।</p>
                    <p>২. উপরের ডানদিকের <strong>⋮ (মেনু)</strong> বাটনে ট্যাপ করুন।</p>
                    <p>৩. <strong>Install app</strong> বা <strong>Add to Home screen</strong> চাপুন।</p>
                    <p className="text-amber-700 dark:text-amber-400">
                      লক্ষ্য করুন: সরাসরি Public/Share অ্যাপ লিংক ব্রাউজারে খুললে SKP অ্যাপ ইনস্টল হবে, AI Studio নয়।
                    </p>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
