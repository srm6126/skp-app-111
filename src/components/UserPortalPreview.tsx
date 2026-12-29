import React, { useState } from 'react';
import { Shield, Smartphone, Wrench, Download } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { apiRequest } from '../lib/adminStore';
import { btnPrimary, btnSecondary, inputCls } from './AdminUI';

const CLIENT_VERSION = '1.0.0';

function isVersionBelow(current: string, min: string): boolean {
  const a = current.split('.').map(Number);
  const b = min.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) < (b[i] || 0)) return true;
    if ((a[i] || 0) > (b[i] || 0)) return false;
  }
  return false;
}

export const UserPortalPreview: React.FC<{ onOpenAdmin: () => void }> = ({ onOpenAdmin }) => {
  const { settings } = useAdmin();
  const [dismissedInstall, setDismissedInstall] = useState(false);
  const [testMsg, setTestMsg] = useState('');
  const [warningCount, setWarningCount] = useState(0);
  const [scanOut, setScanOut] = useState<{
    flagged: boolean;
    flags: string[];
    sanitizedText: string;
    shouldAutoBan: boolean;
  } | null>(null);

  const handleTestMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testMsg.trim()) return;
    try {
      const res = await apiRequest<{
        flagged: boolean;
        flags: string[];
        sanitizedText: string;
        warnings: number;
        shouldAutoBan: boolean;
      }>('/api/content/scan', {
        method: 'POST',
        body: JSON.stringify({
          text: testMsg,
          previousWarnings: warningCount,
          rules: {
            ...settings.contentDetection,
            blockedLanguages: settings.languageFilter.blockedLanguages,
          },
        }),
      });
      setWarningCount(res.warnings);
      setScanOut(res);
    } catch {
      // Ignore transient preview errors
    }
  };

  const b = settings.branding;
  const f = settings.features;
  const m = settings.maintenance;
  const ins = settings.install;

  const blockedByForceUpdate = m.forceUpdateEnable && isVersionBelow(CLIENT_VERSION, m.minAppVersion);

  // Rule 13: Maintenance Mode blocks normal users
  if (m.maintenanceMode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
            <Wrench className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
            {b.appName} is under maintenance
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{m.maintenanceMessage}</p>
          {m.maintenanceEndTime && (
            <p className="mt-2 font-mono text-xs text-slate-500">Expected return: {m.maintenanceEndTime}</p>
          )}
          <div className="mt-6">
            <button type="button" onClick={onOpenAdmin} className={btnSecondary}>
              Open Admin Console (/admin612600)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Rule 14: Force Update blocks old versions
  if (blockedByForceUpdate) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
            <Download className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
            Update Required
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your version ({CLIENT_VERSION}) is older than the required minimum ({m.minAppVersion}). Please update to {m.latestAppVersion}.
          </p>
          <p className="mt-2 text-xs text-slate-500">{m.changelog}</p>
          <div className="mt-6 flex flex-col gap-2">
            <a href={m.updateUrl || '#'} className={btnPrimary}>
              Update Now
            </a>
            <button type="button" onClick={onOpenAdmin} className={btnSecondary}>
              Admin Override (/admin612600)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeBanners = settings.home.banners.filter((x) => x.active);
  const featureList = [
    { name: 'Reels', on: f.enableReels },
    { name: 'Live Streams', on: f.enableLive },
    { name: 'Gaming', on: f.enableGaming },
    { name: 'Shopping', on: f.enableShopping },
    { name: 'Audio & Video Call', on: f.enableAudioVideoCall },
    { name: 'Virtual Gifts', on: f.enableGift },
    { name: 'Referrals', on: f.enableReferral },
    { name: 'Story', on: f.enableStory },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar following 3-zone contract */}
      <header className="flex items-center justify-between gap-8 border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-100">
          {b.appName}
        </span>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
          <a href="#modules" className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white">Modules</a>
          <a href="#banners" className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white">Banners</a>
          <a href="#policies" className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white">Policies</a>
        </nav>

        <button type="button" onClick={onOpenAdmin} className={btnPrimary}>
          <Shield className="h-4 w-4" />
          <span>Admin Console</span>
        </button>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-6 py-12">
        {/* Live Install Banner preview from Section 5 */}
        {ins.enableInstallBanner && !dismissedInstall && (
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-violet-200 bg-violet-50/70 p-5 sm:flex-row sm:items-center dark:border-violet-900/60 dark:bg-violet-950/30">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-600 text-white shrink-0">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {ins.titleText}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {ins.subtitleText} · +{ins.bonusCoins} coins
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => setDismissedInstall(true)} className={btnSecondary}>
                Dismiss
              </button>
              <a href={ins.downloadUrl || '#'} className={btnPrimary}>
                {ins.buttonText}
              </a>
            </div>
          </div>
        )}

        {/* Hero */}
        <section className="max-w-2xl">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-balance text-slate-900 sm:text-5xl dark:text-slate-100">
            {b.appName} — {b.tagline}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            {settings.auth.welcomeText}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Currency: {settings.languageCurrency.currencyCode} ({settings.languageCurrency.currencySymbol}) · Default locale: {settings.languageCurrency.defaultLanguage} · Client v{CLIENT_VERSION}
          </p>
        </section>

        {/* Active Modules reflecting Section 24 live */}
        <section id="modules" className="border-t border-slate-200 pt-8 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Active Platform Modules
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Controlled live from Section 24 Feature Toggles inside the Admin Console.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {featureList.map((item) => (
              <div
                key={item.name}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.name}</div>
                <div className={`mt-1 text-xs font-semibold ${item.on ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}`}>
                  {item.on ? 'Enabled' : 'Disabled'}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Active Banners reflecting Section 4 */}
        {settings.home.showBannerSlider && (
          <section id="banners" className="border-t border-slate-200 pt-8 dark:border-slate-800">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Scheduled Campaigns
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {activeBanners.map((bn) => (
                <div
                  key={bn.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {bn.title}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {bn.startDate} to {bn.endDate} · {bn.link}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Active Policies reflecting Sections 14, 19, 20, 26 */}
        <section id="policies" className="border-t border-slate-200 pt-8 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Live Governance Snapshot
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Session & Auto Logout</div>
              <div className="mt-1 font-medium">
                {settings.session.autoLogoutEnable
                  ? `Idle logout after ${settings.session.inactivityTimeoutMinutes} min`
                  : 'Persistent login (Facebook-style)'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Call Rates (Female Share)</div>
              <div className="mt-1 font-mono tabular-nums font-medium">
                Audio {settings.call.audioRateCoinsPerMin}/m · Video {settings.call.videoRateCoinsPerMin}/m ({settings.call.femaleSharePercent}%)
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Content Safety</div>
              <div className="mt-1 font-medium">
                {settings.contentDetection.maxWarnings} warnings → {settings.contentDetection.autoBanOnThird ? 'Auto-Ban' : 'Manual Review'}
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Live Safety Filter Test
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Try sending a phone number, link, banned word, or blocked language to verify active Admin rules.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                Warnings: {warningCount}/{settings.contentDetection.maxWarnings}
              </span>
            </div>
            <form onSubmit={handleTestMessage} className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={testMsg}
                onChange={(e) => setTestMsg(e.target.value)}
                placeholder="Type a sample message…"
                className={inputCls}
              />
              <button type="submit" className={btnPrimary}>Send Test</button>
              {warningCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setWarningCount(0);
                    setScanOut(null);
                  }}
                  className={btnSecondary}
                >
                  Reset
                </button>
              )}
            </form>
            {scanOut && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`font-semibold ${scanOut.flagged ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                    {scanOut.flagged ? 'Flagged' : 'Clean'}
                  </span>
                  {scanOut.flags.length > 0 && (
                    <span className="text-slate-500">{scanOut.flags.join(', ')}</span>
                  )}
                  {scanOut.shouldAutoBan && (
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      Auto-Ban Triggered
                    </span>
                  )}
                </div>
                <div className="mt-1.5 font-mono text-slate-800 dark:text-slate-200">
                  {scanOut.sanitizedText}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
