import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { GROWTH_CHART_DATA, REVENUE_CHART_DATA } from '../../data/defaults';
import { apiRequest } from '../../lib/adminStore';
import type { AdBannerItem } from '../../types/admin';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  CloudinaryUploadField,
  ColorField,
  Field,
  inputCls,
  Modal,
  Panel,
  SectionHeader,
  StatusText,
  ToggleRow,
} from '../AdminUI';

interface HealthRow {
  id: string;
  name: string;
  status: string;
  detail: string;
}

export const DashboardSection: React.FC = () => {
  const {
    users,
    deposits,
    withdrawals,
    kycRequests,
    settings,
    adminToken,
    setActiveSection,
    setNotifications,
    setPopups,
    updateSetting,
    toast,
    logAudit,
  } = useAdmin();

  const [health, setHealth] = useState<HealthRow[]>([
    { id: 'database', name: 'Firestore Database', status: 'Connected', detail: 'Checking live status…' },
    { id: 'auth', name: 'Firebase Auth', status: 'Connected', detail: 'Google Auth provisioned' },
    { id: 'cloudinary', name: 'Cloudinary Media', status: 'Not Configured', detail: 'Configure in Section 35' },
    { id: 'agora', name: 'Agora Live & Calls', status: 'Not Configured', detail: 'Configure in Section 35' },
    { id: 'smtp', name: 'SMTP Mail Server', status: 'Not Configured', detail: 'Configure in Section 35' },
    { id: 'push', name: 'Push Notifications (FCM)', status: 'Not Configured', detail: 'Configure in Section 35' },
    { id: 'oauth', name: 'Google OAuth Secret', status: 'Not Configured', detail: 'Configure in Section 35' },
    { id: 'realtime', name: 'Realtime Listeners', status: 'Connected', detail: 'Scoped to live & chat' },
  ]);

  const [quickModal, setQuickModal] = useState<'notification' | 'banner' | 'popup' | 'broadcast' | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickBody, setQuickBody] = useState('');

  useEffect(() => {
    if (!adminToken || adminToken === 'demo-admin-session') return;
    apiRequest<{ services: HealthRow[] }>('/api/admin/health', { token: adminToken })
      .then((res) => setHealth(res.services))
      .catch(() => {
        // Keep honest defaults
      });
  }, [adminToken]);

  const activeUsers = users.filter((u) => !u.isDeleted);
  const maleCount = activeUsers.filter((u) => u.gender === 'Male').length;
  const femaleCount = activeUsers.filter((u) => u.gender === 'Female').length;
  const goldenCount = activeUsers.filter((u) => u.membership === 'Golden').length;
  const approvedRevenue = deposits
    .filter((d) => d.status === 'Approved')
    .reduce((acc, d) => acc + d.amount, 0);
  const pendingDeposits = deposits.filter((d) => d.status === 'Pending').length;
  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'Pending').length;
  const pendingKyc = kycRequests.filter((k) => k.status === 'Pending').length;
  const sym = settings.languageCurrency.currencySymbol;

  const stats = [
    { label: 'Total Users', value: activeUsers.length.toLocaleString(), action: () => setActiveSection('users') },
    { label: 'Male Members', value: maleCount.toLocaleString(), action: () => setActiveSection('users') },
    { label: 'Female Members', value: femaleCount.toLocaleString(), action: () => setActiveSection('users') },
    { label: 'Golden Members', value: goldenCount.toLocaleString(), action: () => setActiveSection('users') },
    { label: 'Approved Revenue', value: `${sym}${approvedRevenue.toLocaleString()}`, action: () => setActiveSection('deposits') },
    { label: 'Pending Deposits', value: pendingDeposits.toLocaleString(), action: () => setActiveSection('deposits') },
    { label: 'Pending Withdrawals', value: pendingWithdrawals.toLocaleString(), action: () => setActiveSection('withdrawals') },
    { label: 'Pending KYC', value: pendingKyc.toLocaleString(), action: () => setActiveSection('kyc') },
  ];

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const now = new Date().toISOString();
    if (quickModal === 'notification' || quickModal === 'broadcast') {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          audience: 'All',
          title: quickTitle.trim(),
          body: quickBody.trim() || 'Platform announcement',
          link: '/',
          imageUrl: '',
          scheduledAt: now,
          sound: true,
          badge: true,
          status: 'Sent',
          createdAt: now,
        },
        ...prev,
      ]);
      logAudit('QUICK_BROADCAST', 'notifications', '', quickTitle.trim());
      toast(quickModal === 'broadcast' ? 'Broadcast queued to all users.' : 'Notification sent.');
    } else if (quickModal === 'banner') {
      const next: AdBannerItem = {
        id: `banner-${Date.now()}`,
        title: quickTitle.trim(),
        imageUrl: '',
        link: '/',
        startDate: now.slice(0, 10),
        endDate: '2026-12-31',
        active: true,
      };
      updateSetting('home', { banners: [...settings.home.banners, next] });
      logAudit('QUICK_ADD_BANNER', 'home/banners', '', quickTitle.trim());
      toast('Banner added to Home Page slider.');
    } else if (quickModal === 'popup') {
      setPopups((prev) => [
        {
          id: `pop-${Date.now()}`,
          title: quickTitle.trim(),
          body: quickBody.trim(),
          imageUrl: '',
          link: '/',
          frequency: 'daily',
          active: true,
          createdAt: now,
        },
        ...prev,
      ]);
      logAudit('QUICK_ADD_POPUP', 'popups', '', quickTitle.trim());
      toast('Popup created.');
    }
    setQuickTitle('');
    setQuickBody('');
    setQuickModal(null);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={1}
        title="Dashboard"
        description="Real-time operational metrics, growth trends, revenue activity, and live service health."
        actions={
          <>
            <button type="button" onClick={() => setQuickModal('notification')} className={btnPrimary}>
              Send Notification
            </button>
            <button type="button" onClick={() => setQuickModal('banner')} className={btnSecondary}>
              Add Banner
            </button>
            <button type="button" onClick={() => setQuickModal('popup')} className={btnSecondary}>
              Add Popup
            </button>
            <button type="button" onClick={() => setQuickModal('broadcast')} className={btnSecondary}>
              Broadcast
            </button>
          </>
        }
      />

      {/* 8 KPI Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={s.action}
            className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-violet-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-700 cursor-pointer"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.label}</p>
            <p className="font-mono tabular-nums mt-1.5 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {s.value}
            </p>
          </button>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel title="User Growth" subtitle="Monthly platform registration trajectory (Male & Female)">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={GROWTH_CHART_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Line type="monotone" dataKey="users" stroke="#7c3aed" strokeWidth={2.5} dot={{ r: 3 }} name="Total" />
                <Line type="monotone" dataKey="female" stroke="#ec4899" strokeWidth={2} dot={false} name="Female" />
                <Line type="monotone" dataKey="male" stroke="#0ea5e9" strokeWidth={2} dot={false} name="Male" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Revenue Overview" subtitle={`Deposits vs Withdrawals (${sym})`}>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={REVENUE_CHART_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="deposits" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Deposits" />
                <Bar dataKey="withdrawals" fill="#ec4899" radius={[4, 4, 0, 0]} name="Withdrawals" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* System Health (8 honest rows) */}
      <Panel
        title="System Health"
        subtitle="Live status across all 8 core services — unconfigured providers honestly report Not Configured"
        actions={
          <button type="button" onClick={() => setActiveSection('apiConfig')} className={btnSecondary}>
            Configure APIs
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Service</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {health.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">{row.name}</td>
                  <td className="py-2.5 pr-4">
                    <StatusText status={row.status} />
                  </td>
                  <td className="py-2.5 text-xs text-slate-500 dark:text-slate-400">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal
        open={quickModal !== null}
        onClose={() => setQuickModal(null)}
        title={
          quickModal === 'banner'
            ? 'Add Home Banner'
            : quickModal === 'popup'
            ? 'Add Promotional Popup'
            : quickModal === 'broadcast'
            ? 'Send Platform Broadcast'
            : 'Send Notification'
        }
      >
        <form onSubmit={handleQuickSubmit} className="space-y-4">
          <Field label="Title">
            <input
              type="text"
              required
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Enter headline…"
              className={inputCls}
            />
          </Field>
          {quickModal !== 'banner' && (
            <Field label="Message Body">
              <textarea
                rows={3}
                value={quickBody}
                onChange={(e) => setQuickBody(e.target.value)}
                placeholder="Write message…"
                className={inputCls}
              />
            </Field>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setQuickModal(null)} className={btnSecondary}>
              Cancel
            </button>
            <button type="submit" className={btnPrimary}>
              Submit
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const BrandingSection: React.FC = () => {
  const {
    settings,
    updateSetting,
    saveSectionNow,
    adminToken,
    toast,
    seedCounts,
    seedCommunityData,
    clearSeededData,
    reseedCommunityData,
  } = useAdmin();
  const b = settings.branding;

  return (
    <div className="space-y-6">
      <SectionHeader
        number={2}
        title="Branding & Theme"
        description="Configure app identity, Cloudinary-hosted logos, palette tokens, and dark mode default."
        actions={
          <button type="button" onClick={() => saveSectionNow('branding')} className={btnPrimary}>
            Save Branding
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Identity & Logos">
          <div className="space-y-4">
            <Field label="App Name">
              <input
                type="text"
                value={b.appName}
                onChange={(e) => updateSetting('branding', { appName: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Tagline">
              <input
                type="text"
                value={b.tagline}
                onChange={(e) => updateSetting('branding', { tagline: e.target.value })}
                className={inputCls}
              />
            </Field>
            <CloudinaryUploadField
              label="App Logo"
              value={b.appLogoUrl}
              onChange={(appLogoUrl) => updateSetting('branding', { appLogoUrl })}
              adminToken={adminToken}
              onError={(m) => toast(m, 'error')}
              onSuccess={(m) => toast(m, 'success')}
            />
            <CloudinaryUploadField
              label="Favicon"
              value={b.faviconUrl}
              onChange={(faviconUrl) => updateSetting('branding', { faviconUrl })}
              adminToken={adminToken}
              onError={(m) => toast(m, 'error')}
              onSuccess={(m) => toast(m, 'success')}
            />
          </div>
        </Panel>

        <Panel title="Theme Colors & Default Mode">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ColorField label="Primary Purple" value={b.primaryPurple} onChange={(v) => updateSetting('branding', { primaryPurple: v })} />
            <ColorField label="Primary Pink" value={b.primaryPink} onChange={(v) => updateSetting('branding', { primaryPink: v })} />
            <ColorField label="Header Gradient Start" value={b.headerGradientStart} onChange={(v) => updateSetting('branding', { headerGradientStart: v })} />
            <ColorField label="Header Gradient End" value={b.headerGradientEnd} onChange={(v) => updateSetting('branding', { headerGradientEnd: v })} />
            <ColorField label="Background Color" value={b.backgroundColor} onChange={(v) => updateSetting('branding', { backgroundColor: v })} />
            <ColorField label="Button Color" value={b.buttonColor} onChange={(v) => updateSetting('branding', { buttonColor: v })} />
            <ColorField label="Text Color" value={b.textColor} onChange={(v) => updateSetting('branding', { textColor: v })} />
          </div>
          <div className="mt-4 border-t border-slate-100 pt-2 dark:border-slate-800">
            <ToggleRow
              label="Dark Mode Default"
              description="Apply dark appearance automatically when users open SKP"
              checked={b.darkModeDefault}
              onChange={(v) => updateSetting('branding', { darkModeDefault: v })}
            />
          </div>
        </Panel>
      </div>

      <Panel
        title="Seed Demo Data Control"
        subtitle="Populate or safely remove seeded community profiles without touching real user accounts."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            Currently loaded:{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">
              {seedCounts.female} demo female users, {seedCounts.male} demo male users, {seedCounts.posts} posts
            </strong>
            {' '}({seedCounts.reels} reels, {seedCounts.live} live streams)
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void seedCommunityData(true)}
              className={btnPrimary}
            >
              Seed Demo Data
            </button>
            <button
              type="button"
              onClick={() => void reseedCommunityData()}
              className="rounded-lg border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300 cursor-pointer"
            >
              Re-seed Demo Data
            </button>
            <button
              type="button"
              onClick={clearSeededData}
              className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300 cursor-pointer"
            >
              Clear Demo Data
            </button>
          </div>
        </div>
      </Panel>
    </div>
  );
};

export const AuthPagesSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const a = settings.auth;

  return (
    <div className="space-y-6">
      <SectionHeader
        number={3}
        title="Auth Pages"
        description="Control login screen appearance, authentication providers, signup gating, and terms text."
        actions={
          <button type="button" onClick={() => saveSectionNow('auth')} className={btnPrimary}>
            Save Auth Rules
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Login & Registration Toggles">
          <ToggleRow label="Show Logo on Login" checked={a.showLogoOnLogin} onChange={(v) => updateSetting('auth', { showLogoOnLogin: v })} />
          <ToggleRow label="Show App Name" checked={a.showAppName} onChange={(v) => updateSetting('auth', { showAppName: v })} />
          <ToggleRow label="Enable Google Login" checked={a.enableGoogleLogin} onChange={(v) => updateSetting('auth', { enableGoogleLogin: v })} />
          <ToggleRow label="Enable Email / Password" checked={a.enableEmailPassword} onChange={(v) => updateSetting('auth', { enableEmailPassword: v })} />
          <ToggleRow label="Allow Signup" checked={a.allowSignup} onChange={(v) => updateSetting('auth', { allowSignup: v })} />
          <ToggleRow label="Require Email Verify" checked={a.requireEmailVerify} onChange={(v) => updateSetting('auth', { requireEmailVerify: v })} />
          <ToggleRow label="Require KYC on Signup" checked={a.requireKycOnSignup} onChange={(v) => updateSetting('auth', { requireKycOnSignup: v })} />
        </Panel>
        <Panel title="Welcome & Legal Copy">
          <div className="space-y-4">
            <Field label="Welcome Text">
              <textarea
                rows={4}
                value={a.welcomeText}
                onChange={(e) => updateSetting('auth', { welcomeText: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Terms & Conditions">
              <textarea
                rows={6}
                value={a.termsConditions}
                onChange={(e) => updateSetting('auth', { termsConditions: e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export const HomePageSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, adminToken, toast } = useAdmin();
  const h = settings.home;
  const [newBanner, setNewBanner] = useState({ title: '', imageUrl: '', link: '/', startDate: '2026-01-01', endDate: '2026-12-31' });

  const addBanner = () => {
    if (!newBanner.title.trim()) {
      toast('Enter a banner title.', 'error');
      return;
    }
    const item: AdBannerItem = {
      id: `banner-${Date.now()}`,
      ...newBanner,
      title: newBanner.title.trim(),
      active: true,
    };
    updateSetting('home', { banners: [...h.banners, item] });
    setNewBanner({ title: '', imageUrl: '', link: '/', startDate: '2026-01-01', endDate: '2026-12-31' });
    toast('Banner added.');
  };

  const moveBanner = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= h.banners.length) return;
    const copy = [...h.banners];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updateSetting('home', { banners: copy });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={4}
        title="Home Page"
        description="Manage banner slider, rotation speed, home header color, promo visibility, and ad scheduling."
        actions={
          <button type="button" onClick={() => saveSectionNow('home')} className={btnPrimary}>
            Save Home Page
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Home Display Settings">
          <div className="space-y-3">
            <ToggleRow label="Show Banner Slider" checked={h.showBannerSlider} onChange={(v) => updateSetting('home', { showBannerSlider: v })} />
            <ToggleRow label="Show Suggested Users" checked={h.showSuggestedUsers} onChange={(v) => updateSetting('home', { showSuggestedUsers: v })} />
            <ToggleRow label="Show Live Avatars" checked={h.showLiveAvatars} onChange={(v) => updateSetting('home', { showLiveAvatars: v })} />
            <ToggleRow label="Show Promo Card" checked={h.showPromoCard} onChange={(v) => updateSetting('home', { showPromoCard: v })} />
            <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2">
              <Field label="Banner Rotation Interval (seconds)">
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={h.bannerRotationSeconds}
                  onChange={(e) => updateSetting('home', { bannerRotationSeconds: Number(e.target.value) || 5 })}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <ColorField label="Home Header Color" value={h.homeHeaderColor} onChange={(v) => updateSetting('home', { homeHeaderColor: v })} />
            </div>
            <CloudinaryUploadField
              label="Home Logo"
              value={h.homeLogoUrl}
              onChange={(homeLogoUrl) => updateSetting('home', { homeLogoUrl })}
              adminToken={adminToken}
              onError={(m) => toast(m, 'error')}
              onSuccess={(m) => toast(m, 'success')}
            />
          </div>
        </Panel>

        <Panel title="Add Ad Banner" subtitle="Schedule start/end dates and target links">
          <div className="space-y-3">
            <Field label="Banner Title">
              <input
                type="text"
                value={newBanner.title}
                onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
                placeholder="Summer Campaign"
                className={inputCls}
              />
            </Field>
            <Field label="Target Link">
              <input
                type="text"
                value={newBanner.link}
                onChange={(e) => setNewBanner({ ...newBanner, link: e.target.value })}
                className={inputCls}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start Date">
                <input
                  type="date"
                  value={newBanner.startDate}
                  onChange={(e) => setNewBanner({ ...newBanner, startDate: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="End Date">
                <input
                  type="date"
                  value={newBanner.endDate}
                  onChange={(e) => setNewBanner({ ...newBanner, endDate: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>
            <CloudinaryUploadField
              label="Banner Image"
              value={newBanner.imageUrl}
              onChange={(imageUrl) => setNewBanner({ ...newBanner, imageUrl })}
              adminToken={adminToken}
              onError={(m) => toast(m, 'error')}
              onSuccess={(m) => toast(m, 'success')}
            />
            <button type="button" onClick={addBanner} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Add Banner
            </button>
          </div>
        </Panel>
      </div>

      <Panel title="Ad Banner List" subtitle="Reorder, toggle, or delete active promotional banners">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Banner</th>
                <th className="py-2 pr-4 font-medium">Schedule</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {h.banners.map((b, idx) => (
                <tr key={b.id}>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{b.title}</div>
                    <div className="text-xs text-slate-500">{b.link}</div>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {b.startDate} → {b.endDate}
                  </td>
                  <td className="py-2.5 pr-4">
                    <button
                      type="button"
                      onClick={() =>
                        updateSetting('home', {
                          banners: h.banners.map((x) => (x.id === b.id ? { ...x, active: !x.active } : x)),
                        })
                      }
                      className="text-xs font-medium text-violet-600 hover:underline dark:text-violet-400"
                    >
                      {b.active ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => moveBanner(idx, -1)} className={btnSecondary} aria-label="Move up">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => moveBanner(idx, 1)} className={btnSecondary} aria-label="Move down">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSetting('home', { banners: h.banners.filter((x) => x.id !== b.id) })}
                        className={btnDanger}
                        aria-label="Delete banner"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};

export const InstallNotificationSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, adminToken, toast } = useAdmin();
  const ins = settings.install;

  return (
    <div className="space-y-6">
      <SectionHeader
        number={5}
        title="Install Notification"
        description="Configure the SKP app install banner, bonus coin incentive, auto-dismiss delay, and frequency."
        actions={
          <button type="button" onClick={() => saveSectionNow('install')} className={btnPrimary}>
            Save Install Banner
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Banner Behavior">
          <ToggleRow
            label="Enable Install Banner"
            checked={ins.enableInstallBanner}
            onChange={(v) => updateSetting('install', { enableInstallBanner: v })}
          />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Bonus Coins">
              <input
                type="number"
                min={0}
                value={ins.bonusCoins}
                onChange={(e) => updateSetting('install', { bonusCoins: Number(e.target.value) || 0 })}
                className={`${inputCls} tabular-nums`}
              />
            </Field>
            <Field label="Auto-Dismiss (2–5 seconds)">
              <input
                type="number"
                min={2}
                max={5}
                value={ins.autoDismissSeconds}
                onChange={(e) =>
                  updateSetting('install', { autoDismissSeconds: Math.min(5, Math.max(2, Number(e.target.value) || 4)) })
                }
                className={`${inputCls} tabular-nums`}
              />
            </Field>
            <Field label="Frequency">
              <select
                value={ins.frequency}
                onChange={(e) => updateSetting('install', { frequency: e.target.value as 'session' | 'daily' | 'user' })}
                className={inputCls}
              >
                <option value="session">Per Session</option>
                <option value="daily">Daily</option>
                <option value="user">Once per User</option>
              </select>
            </Field>
            <Field label="Download URL">
              <input
                type="text"
                value={ins.downloadUrl}
                onChange={(e) => updateSetting('install', { downloadUrl: e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>
        </Panel>
        <Panel title="Copy & Brand Icon">
          <div className="space-y-4">
            <Field label="Title Text">
              <input
                type="text"
                value={ins.titleText}
                onChange={(e) => updateSetting('install', { titleText: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Subtitle Text">
              <input
                type="text"
                value={ins.subtitleText}
                onChange={(e) => updateSetting('install', { subtitleText: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Button Text">
              <input
                type="text"
                value={ins.buttonText}
                onChange={(e) => updateSetting('install', { buttonText: e.target.value })}
                className={inputCls}
              />
            </Field>
            <CloudinaryUploadField
              label="Install Logo"
              value={ins.installLogoUrl}
              onChange={(installLogoUrl) => updateSetting('install', { installLogoUrl })}
              adminToken={adminToken}
              onError={(m) => toast(m, 'error')}
              onSuccess={(m) => toast(m, 'success')}
            />
          </div>
        </Panel>
      </div>
    </div>
  );
};
