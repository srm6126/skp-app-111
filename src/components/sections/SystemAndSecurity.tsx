import React, { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, ShieldAlert, Upload } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { apiRequest, downloadCsv, downloadJson, loadApiConfigsFromFirestore, PAGE_SIZE, saveApiConfigToFirestore } from '../../lib/adminStore';
import type { AllAdminSettings, ApiProviderStatus } from '../../types/admin';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  Field,
  inputCls,
  PaginationBar,
  Panel,
  SectionHeader,
  StatusText,
  ToggleRow,
} from '../AdminUI';

export const FeatureTogglesSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const f = settings.features;
  return (
    <div className="space-y-6">
      <SectionHeader
        number={24}
        title="Feature Toggles"
        description="Global switches affecting platform modules immediately without code changes. Story defaults to OFF."
        actions={<button type="button" onClick={() => saveSectionNow('features')} className={btnPrimary}>Save Feature Toggles</button>}
      />
      <Panel>
        <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
          <div>
            <ToggleRow label="Enable Reels" checked={f.enableReels} onChange={(v) => updateSetting('features', { enableReels: v })} />
            <ToggleRow label="Reels Upload — Female" checked={f.reelsUploadFemale} onChange={(v) => updateSetting('features', { reelsUploadFemale: v })} />
            <ToggleRow label="Reels Upload — Male (Golden only)" checked={f.reelsUploadMaleGoldenOnly} onChange={(v) => updateSetting('features', { reelsUploadMaleGoldenOnly: v })} />
            <ToggleRow label="Allow Music on Reels" checked={f.allowMusic} onChange={(v) => updateSetting('features', { allowMusic: v })} />
            <ToggleRow label="Enable Live" checked={f.enableLive} onChange={(v) => updateSetting('features', { enableLive: v })} />
            <ToggleRow label="Enable Gaming" checked={f.enableGaming} onChange={(v) => updateSetting('features', { enableGaming: v })} />
            <ToggleRow label="Enable Shopping" checked={f.enableShopping} onChange={(v) => updateSetting('features', { enableShopping: v })} />
          </div>
          <div>
            <ToggleRow label="Enable Audio / Video Call" checked={f.enableAudioVideoCall} onChange={(v) => updateSetting('features', { enableAudioVideoCall: v })} />
            <ToggleRow label="Enable Gift" checked={f.enableGift} onChange={(v) => updateSetting('features', { enableGift: v })} />
            <ToggleRow label="Enable Referral" checked={f.enableReferral} onChange={(v) => updateSetting('features', { enableReferral: v })} />
            <ToggleRow label="Enable Daily Check-in" checked={f.enableDailyCheckIn} onChange={(v) => updateSetting('features', { enableDailyCheckIn: v })} />
            <ToggleRow label="Enable Free Spin" checked={f.enableFreeSpin} onChange={(v) => updateSetting('features', { enableFreeSpin: v })} />
            <ToggleRow label="Enable Boost" checked={f.enableBoost} onChange={(v) => updateSetting('features', { enableBoost: v })} />
            <ToggleRow label="Enable Story (OFF by default)" checked={f.enableStory} onChange={(v) => updateSetting('features', { enableStory: v })} />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 max-w-md">
          <Field label="Max Reel Duration (sec)">
            <input type="number" value={f.maxReelDurationSec} onChange={(e) => updateSetting('features', { maxReelDurationSec: Number(e.target.value) || 60 })} className={`${inputCls} tabular-nums`} />
          </Field>
          <Field label="Max Reel Size (MB)">
            <input type="number" value={f.maxReelSizeMb} onChange={(e) => updateSetting('features', { maxReelSizeMb: Number(e.target.value) || 25 })} className={`${inputCls} tabular-nums`} />
          </Field>
        </div>
      </Panel>
    </div>
  );
};

export const SecuritySection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, adminToken, logoutAdmin, logAudit, toast } = useAdmin();
  const s = settings.security;

  const forceLogoutAll = async () => {
    try {
      await apiRequest('/api/admin/auth/force-logout-all', { method: 'POST', token: adminToken });
      logAudit('FORCE_LOGOUT_ALL', 'sessions', '', 'All active sessions invalidated');
      await logoutAdmin('All sessions invalidated. Sign in again.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={25}
        title="Security"
        description="Protect admin access with lockouts, IP allow/block lists, device fingerprinting, and global revocation."
        actions={
          <>
            <button type="button" onClick={forceLogoutAll} className={btnDanger}>Force Logout All Devices</button>
            <button type="button" onClick={() => saveSectionNow('security')} className={btnPrimary}>Save Security</button>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Protection Controls">
          <ToggleRow label="Two-Factor Auth (Admin)" checked={s.adminTwoFactorAuth} onChange={(v) => updateSetting('security', { adminTwoFactorAuth: v })} />
          <ToggleRow label="Suspicious Login Alert" checked={s.suspiciousAlert} onChange={(v) => updateSetting('security', { suspiciousAlert: v })} />
          <ToggleRow label="Auto-Suspend on 3 Warnings" checked={s.autoSuspendOnThreeWarnings} onChange={(v) => updateSetting('security', { autoSuspendOnThreeWarnings: v })} />
          <ToggleRow label="Device Fingerprint Check" checked={s.deviceFingerprint} onChange={(v) => updateSetting('security', { deviceFingerprint: v })} />
          <div className="mt-4 grid grid-cols-2 gap-4">
            <Field label="Login Attempt Limit"><input type="number" min={1} value={s.loginAttemptLimit} onChange={(e) => updateSetting('security', { loginAttemptLimit: Number(e.target.value) || 5 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Lockout Time (min)"><input type="number" min={1} value={s.lockoutMinutes} onChange={(e) => updateSetting('security', { lockoutMinutes: Number(e.target.value) || 15 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Session Timeout (min)"><input type="number" min={5} value={s.sessionTimeoutMinutes} onChange={(e) => updateSetting('security', { sessionTimeoutMinutes: Number(e.target.value) || 30 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Suspension Duration (days)"><input type="number" min={1} value={s.suspensionDurationDays} onChange={(e) => updateSetting('security', { suspensionDurationDays: Number(e.target.value) || 7 })} className={`${inputCls} tabular-nums`} /></Field>
          </div>
        </Panel>
        <Panel title="IP Access Rules">
          <div className="space-y-4">
            <Field label="IP Whitelist (one per line)">
              <textarea rows={4} value={s.ipWhitelist} onChange={(e) => updateSetting('security', { ipWhitelist: e.target.value })} placeholder="Leave empty to allow all IPs" className={`${inputCls} font-mono text-xs`} />
            </Field>
            <Field label="Blocked IPs (one per line)">
              <textarea rows={4} value={s.blockedIps} onChange={(e) => updateSetting('security', { blockedIps: e.target.value })} placeholder="e.g. 203.0.113.10" className={`${inputCls} font-mono text-xs`} />
            </Field>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export const SessionControlSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, users, adminToken, logoutAdmin, logAudit, toast, lastActivityAt, resetActivityTimer } = useAdmin();
  const ss = settings.session;
  const [targetUserId, setTargetUserId] = useState(users[0]?.id || '');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const remainingSec = Math.max(
    0,
    Math.round(ss.inactivityTimeoutMinutes * 60 - (nowMs - lastActivityAt) / 1000),
  );
  const remMin = Math.floor(remainingSec / 60);
  const remSec = remainingSec % 60;

  const forceUserLogout = async () => {
    if (!targetUserId) return;
    try {
      await apiRequest('/api/admin/auth/force-logout-user', {
        method: 'POST',
        token: adminToken,
        body: JSON.stringify({ userId: targetUserId }),
      });
      logAudit('FORCE_LOGOUT_USER', `users/${targetUserId}`);
      toast(`Forced logout for user ${targetUserId}.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed.', 'error');
    }
  };

  const forceAll = async () => {
    try {
      await apiRequest('/api/admin/auth/force-logout-all', { method: 'POST', token: adminToken });
      logAudit('FORCE_LOGOUT_ALL_USERS', 'sessions');
      await logoutAdmin('All user & admin sessions invalidated.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed.', 'error');
    }
  };

  const clearExpired = async () => {
    try {
      const res = await apiRequest<{ cleared: number }>('/api/admin/auth/clear-expired-sessions', { method: 'POST', token: adminToken });
      toast(`Cleared ${res.cleared} expired/revoked session token(s).`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={26}
        title="Session & Auto Logout"
        description="Enforce inactivity timeouts immediately across all users or switch to Facebook-style persistent login."
        actions={<button type="button" onClick={() => saveSectionNow('session')} className={btnPrimary}>Save Session Policy</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Auto Logout Policy" subtitle="Takes effect immediately in this console and the user portal">
          <ToggleRow
            label="Auto Logout Enable"
            description={ss.autoLogoutEnable ? 'ON — Automatically logs out idle users' : 'OFF — Facebook-style persistent session until manual logout'}
            checked={ss.autoLogoutEnable}
            onChange={(v) => updateSetting('session', { autoLogoutEnable: v })}
          />
          <ToggleRow
            label="Remember Me Enable"
            description="Shows Remember Me option on login (30 days)"
            checked={ss.rememberMeEnable}
            onChange={(v) => updateSetting('session', { rememberMeEnable: v })}
          />
          <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
            <span className="text-slate-600 dark:text-slate-400">
              {ss.autoLogoutEnable
                ? `Live idle countdown: ${String(remMin).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`
                : 'Auto-logout disabled — session stays active until manual sign out'}
            </span>
            {ss.autoLogoutEnable && (
              <button type="button" onClick={resetActivityTimer} className="font-medium text-violet-600 hover:underline dark:text-violet-400 cursor-pointer">
                Reset Timer
              </button>
            )}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Inactivity Timeout (minutes)">
              <select
                value={ss.inactivityTimeoutMinutes}
                onChange={(e) => updateSetting('session', { inactivityTimeoutMinutes: Number(e.target.value) })}
                className={inputCls}
              >
                {[15, 30, 60, 120, 240].map((m) => (
                  <option key={m} value={m}>{m} minutes</option>
                ))}
              </select>
            </Field>
            <Field label="Background Inactivity Timeout (min)">
              <input type="number" min={1} value={ss.backgroundInactivityTimeoutMinutes} onChange={(e) => updateSetting('session', { backgroundInactivityTimeoutMinutes: Number(e.target.value) || 30 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Session Timeout (minutes)">
              <input type="number" min={5} value={ss.sessionTimeoutMinutes} onChange={(e) => updateSetting('session', { sessionTimeoutMinutes: Number(e.target.value) || 1440 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Token Expiry (days)">
              <input type="number" min={1} value={ss.tokenExpiryDays} onChange={(e) => updateSetting('session', { tokenExpiryDays: Number(e.target.value) || 7 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Active Sessions Limit">
              <input type="number" min={1} max={20} value={ss.activeSessionsLimit} onChange={(e) => updateSetting('session', { activeSessionsLimit: Number(e.target.value) || 3 })} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>
        </Panel>

        <Panel title="Session Revocation Controls">
          <div className="space-y-4">
            <Field label="Force Logout Specific User">
              <div className="flex gap-2">
                <select value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} className={inputCls}>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.displayName} (@{u.username})</option>)}
                </select>
                <button type="button" onClick={forceUserLogout} className={btnSecondary}>Logout User</button>
              </div>
            </Field>
            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button" onClick={forceAll} className={btnDanger}>Force Logout All Users</button>
              <button type="button" onClick={clearExpired} className={btnSecondary}>Clear Expired Sessions</button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export const MaintenanceSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const m = settings.maintenance;
  return (
    <div className="space-y-6">
      <SectionHeader
        number={30}
        title="Maintenance & Force Update"
        description="Block normal users immediately during maintenance or enforce minimum app version upgrades."
        actions={<button type="button" onClick={() => saveSectionNow('maintenance')} className={btnPrimary}>Save Maintenance Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Maintenance Mode">
          <ToggleRow label="Maintenance Mode" description="Immediately blocks normal users on the SKP portal" checked={m.maintenanceMode} onChange={(v) => updateSetting('maintenance', { maintenanceMode: v })} />
          <div className="mt-4 space-y-3">
            <Field label="Maintenance Message"><textarea rows={3} value={m.maintenanceMessage} onChange={(e) => updateSetting('maintenance', { maintenanceMessage: e.target.value })} className={inputCls} /></Field>
            <Field label="Maintenance End Time"><input type="datetime-local" value={m.maintenanceEndTime} onChange={(e) => updateSetting('maintenance', { maintenanceEndTime: e.target.value })} className={inputCls} /></Field>
            <Field label="Whitelist IPs"><textarea rows={3} value={m.whitelistIps} onChange={(e) => updateSetting('maintenance', { whitelistIps: e.target.value })} className={`${inputCls} font-mono text-xs`} /></Field>
          </div>
        </Panel>
        <Panel title="Force Update">
          <ToggleRow label="Force Update Enable" description="Blocks older client versions until updated" checked={m.forceUpdateEnable} onChange={(v) => updateSetting('maintenance', { forceUpdateEnable: v })} />
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Minimum App Version"><input type="text" value={m.minAppVersion} onChange={(e) => updateSetting('maintenance', { minAppVersion: e.target.value })} className={`${inputCls} font-mono`} /></Field>
              <Field label="Latest App Version"><input type="text" value={m.latestAppVersion} onChange={(e) => updateSetting('maintenance', { latestAppVersion: e.target.value })} className={`${inputCls} font-mono`} /></Field>
            </div>
            <Field label="Update URL"><input type="text" value={m.updateUrl} onChange={(e) => updateSetting('maintenance', { updateUrl: e.target.value })} className={inputCls} /></Field>
            <Field label="Changelog"><textarea rows={3} value={m.changelog} onChange={(e) => updateSetting('maintenance', { changelog: e.target.value })} className={inputCls} /></Field>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export const ExportImportSection: React.FC = () => {
  const { users, deposits, withdrawals, orders, auditLogs, settings, replaceAllSettings, logAudit, toast } = useAdmin();
  const fileRef = useRef<HTMLInputElement>(null);
  const [gdprUserId, setGdprUserId] = useState(users[0]?.id || '');

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as AllAdminSettings;
      if (!parsed || typeof parsed !== 'object' || !parsed.branding) {
        throw new Error('Invalid settings JSON structure.');
      }
      replaceAllSettings(parsed);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to import JSON.', 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleGdprExport = () => {
    const target = users.find((u) => u.id === gdprUserId);
    if (!target) {
      toast('Select a user first.', 'error');
      return;
    }
    const bundle = {
      exportedAt: new Date().toISOString(),
      gdprSubject: {
        id: target.id,
        displayName: target.displayName,
        username: target.username,
        email: target.email,
        phone: target.phone,
        gender: target.gender,
        status: target.status,
        membership: target.membership,
        coins: target.coins,
        bonusCoins: target.bonusCoins,
        warnings: target.warnings,
        createdAt: target.createdAt,
      },
      deposits: deposits.filter((d) => d.userId === target.id),
      withdrawals: withdrawals.filter((w) => w.userId === target.id),
      orders: orders.filter((o) => o.userName === target.displayName),
      auditTrail: auditLogs.filter((a) => a.target.includes(target.id)),
    };
    downloadJson(`skp-gdpr-${target.username}.json`, bundle);
    logAudit('GDPR_EXPORT', `users/${target.id}`, '', 'Downloaded GDPR archive JSON');
    toast(`GDPR data archive exported for @${target.username}.`);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={32}
        title="Export / Import"
        description="Download real CSV spreadsheets, GDPR user data archives, or export and restore the 35-section settings JSON."
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="CSV Data Exports">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button type="button" onClick={() => { downloadCsv('skp-users.csv', users as unknown as Record<string, unknown>[]); toast('Users CSV downloaded.'); }} className={btnSecondary}>
              <Download className="h-4 w-4" /> Export Users CSV
            </button>
            <button type="button" onClick={() => {
              const txns = [
                ...deposits.map((d) => ({ type: 'deposit', ...d })),
                ...withdrawals.map((w) => ({ type: 'withdrawal', ...w })),
              ];
              downloadCsv('skp-transactions.csv', txns as unknown as Record<string, unknown>[]);
              toast('Transactions CSV downloaded.');
            }} className={btnSecondary}>
              <Download className="h-4 w-4" /> Export Transactions CSV
            </button>
            <button type="button" onClick={() => { downloadCsv('skp-orders.csv', orders as unknown as Record<string, unknown>[]); toast('Orders CSV downloaded.'); }} className={btnSecondary}>
              <Download className="h-4 w-4" /> Export Orders CSV
            </button>
            <button type="button" onClick={() => { downloadCsv('skp-audit-log.csv', auditLogs as unknown as Record<string, unknown>[]); toast('Audit Log CSV downloaded.'); }} className={btnSecondary}>
              <Download className="h-4 w-4" /> Export Audit Log CSV
            </button>
          </div>
        </Panel>
        <Panel title="Settings JSON Snapshot">
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => { downloadJson('skp-admin-settings.json', settings); toast('Settings JSON exported.'); }} className={btnPrimary}>
              <Download className="h-4 w-4" /> Export Settings JSON
            </button>
            <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
            <button type="button" onClick={() => fileRef.current?.click()} className={btnSecondary}>
              <Upload className="h-4 w-4" /> Import Settings JSON
            </button>
          </div>
        </Panel>
      </div>
      <Panel title="GDPR User Data Export" subtitle="Download a complete personal record archive for a specific user (profile, deposits, withdrawals, orders, audit trail).">
        <div className="flex flex-wrap items-center gap-3">
          <select value={gdprUserId} onChange={(e) => setGdprUserId(e.target.value)} className={`${inputCls} max-w-sm`}>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.displayName} (@{u.username})</option>
            ))}
          </select>
          <button type="button" onClick={handleGdprExport} className={btnSecondary}>
            <Download className="h-4 w-4" /> Download User Archive (JSON)
          </button>
        </div>
      </Panel>
    </div>
  );
};

export const SystemBackupSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, users, deposits, withdrawals, kycRequests, products, orders, gifts, auditLogs, errorLogs, adminToken, replaceAllSettings, toast, logAudit } = useAdmin();
  const bk = settings.backup;
  const restoreRef = useRef<HTMLInputElement>(null);
  const [health, setHealth] = useState<{ id: string; name: string; status: string; detail: string }[]>([]);

  useEffect(() => {
    if (!adminToken || adminToken === 'demo-admin-session') return;
    apiRequest<{ services: typeof health }>('/api/admin/health', { token: adminToken })
      .then((res) => setHealth(res.services))
      .catch(() => {});
  }, [adminToken]);

  const createBackupNow = () => {
    const now = new Date().toISOString();
    downloadJson(`skp-backup-${now.slice(0, 10)}.json`, {
      exportedAt: now,
      settings,
      users,
      deposits,
      withdrawals,
      kycRequests,
      products,
      orders,
      gifts,
      auditLogs,
    });
    updateSetting('backup', { lastBackupAt: now });
    logAudit('CREATE_BACKUP', 'backup', '', now);
    toast('Real backup snapshot downloaded.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { settings?: AllAdminSettings };
      if (parsed.settings?.branding) {
        replaceAllSettings(parsed.settings);
        toast('Backup settings restored.');
      } else {
        throw new Error('Backup file does not contain valid settings.');
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Restore failed.', 'error');
    } finally {
      if (restoreRef.current) restoreRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={33}
        title="System & Backup"
        description="Automated backup schedules, instant real file backup/restore, system health, and error logs."
        actions={<button type="button" onClick={() => saveSectionNow('backup')} className={btnPrimary}>Save Backup Policy</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Backup Policy">
          <ToggleRow label="Auto Backup" checked={bk.autoBackup} onChange={(v) => updateSetting('backup', { autoBackup: v })} />
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Field label="Frequency">
              <select value={bk.frequency} onChange={(e) => updateSetting('backup', { frequency: e.target.value as 'Daily' | 'Weekly' })} className={inputCls}>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
              </select>
            </Field>
            <Field label="Backup Time"><input type="time" value={bk.backupTime} onChange={(e) => updateSetting('backup', { backupTime: e.target.value })} className={inputCls} /></Field>
            <Field label="Retention (days)"><input type="number" min={1} value={bk.retentionDays} onChange={(e) => updateSetting('backup', { retentionDays: Number(e.target.value) || 30 })} className={`${inputCls} tabular-nums`} /></Field>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={createBackupNow} className={btnPrimary}><Download className="h-4 w-4" /> Create Backup Now</button>
            <input ref={restoreRef} type="file" accept="application/json" onChange={handleRestore} className="hidden" />
            <button type="button" onClick={() => restoreRef.current?.click()} className={btnSecondary}><Upload className="h-4 w-4" /> Restore Backup</button>
          </div>
          {bk.lastBackupAt && <p className="mt-2 text-xs text-slate-500">Last backup: {bk.lastBackupAt}</p>}
        </Panel>
        <Panel title="System Health (8 Services)">
          <div className="divide-y divide-slate-100 text-sm dark:divide-slate-800/70">
            {health.map((row) => (
              <div key={row.id} className="flex items-center justify-between py-2">
                <span>{row.name}</span>
                <StatusText status={row.status} />
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <Panel title="Recent Error Logs" actions={<button type="button" onClick={() => downloadCsv('skp-audit-logs.csv', auditLogs as unknown as Record<string, unknown>[])} className={btnSecondary}>Export Audit CSV</button>}>
        <div className="space-y-2 text-xs font-mono">
          {errorLogs.map((e) => (
            <div key={e.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-100 py-2 dark:border-slate-800">
              <span>[{e.level}] {e.message}</span>
              <span className="text-slate-400">{e.endpoint} · {e.createdAt.slice(0, 19)}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
};

export const AuditLogsSection: React.FC = () => {
  const { auditLogs, errorLogs, setErrorLogs, loginHistory, toast } = useAdmin();
  const [actorFilter, setActorFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);

  const filtered = auditLogs.filter((l) => {
    if (actorFilter && !l.actor.toLowerCase().includes(actorFilter.toLowerCase())) return false;
    if (actionFilter && !l.action.toLowerCase().includes(actionFilter.toLowerCase())) return false;
    if (dateFilter && !l.createdAt.startsWith(dateFilter)) return false;
    return true;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <SectionHeader
        number={34}
        title="Audit & Error Logs"
        description="Filterable audit trail of all financial and administrative actions, error logs, and login history."
        actions={
          <button
            type="button"
            onClick={() => {
              downloadCsv('skp-audit-log.csv', filtered as unknown as Record<string, unknown>[]);
              toast('Audit Log CSV downloaded.');
            }}
            className={btnSecondary}
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        }
      />

      <Panel title="Audit Log">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input type="text" value={actorFilter} onChange={(e) => { setActorFilter(e.target.value); setPage(1); }} placeholder="Filter by actor…" className={inputCls} />
          <input type="text" value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }} placeholder="Filter by action…" className={inputCls} />
          <input type="date" value={dateFilter} onChange={(e) => { setDateFilter(e.target.value); setPage(1); }} className={inputCls} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <th className="py-2 pr-3 font-medium">Actor</th>
                <th className="py-2 pr-3 font-medium">Action</th>
                <th className="py-2 pr-3 font-medium">Target</th>
                <th className="py-2 pr-3 font-medium">Old → New</th>
                <th className="py-2 pr-3 font-medium">IP</th>
                <th className="py-2 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono dark:divide-slate-800/70">
              {paged.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 pr-3">{l.actor}</td>
                  <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">{l.action}</td>
                  <td className="py-2 pr-3 text-slate-500">{l.target}</td>
                  <td className="py-2 pr-3 text-slate-500">{l.oldValue || '—'} → {l.newValue || '—'}</td>
                  <td className="py-2 pr-3">{l.ip}</td>
                  <td className="py-2 tabular-nums text-slate-400">{l.createdAt.slice(0, 19).replace('T', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationBar page={page} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
      </Panel>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel
          title="Error Logs"
          actions={
            errorLogs.length > 0 ? (
              <button type="button" onClick={() => { setErrorLogs([]); toast('Error logs cleared.'); }} className={btnSecondary}>
                Clear
              </button>
            ) : undefined
          }
        >
          <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800/70">
            {errorLogs.length === 0 ? (
              <p className="py-4 text-slate-500">No error logs recorded.</p>
            ) : errorLogs.map((e) => (
              <div key={e.id} className="py-2.5">
                <div className="flex justify-between">
                  <StatusText status={e.level} />
                  <span className="font-mono text-slate-400">{e.endpoint}</span>
                </div>
                <div className="mt-1 text-slate-700 dark:text-slate-300">{e.message}</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Login History">
          <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800/70">
            {loginHistory.map((h) => (
              <div key={h.id} className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-medium font-mono">{h.user}</div>
                  <div className="text-slate-500">{h.device} · {h.ip}</div>
                </div>
                <StatusText status={h.status} />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
};

interface ProviderDef {
  id: ApiProviderStatus['provider'];
  title: string;
  fields: { key: string; label: string; secret?: boolean; placeholder?: string }[];
}

const PROVIDER_DEFS: ProviderDef[] = [
  {
    id: 'cloudinary',
    title: 'Cloudinary (Images & Video)',
    fields: [
      { key: 'cloudName', label: 'Cloud Name', placeholder: 'e.g. skp-media' },
      { key: 'apiKey', label: 'API Key', secret: true },
      { key: 'apiSecret', label: 'API Secret', secret: true },
    ],
  },
  {
    id: 'agora',
    title: 'Agora (Live & Audio/Video Calls)',
    fields: [
      { key: 'appId', label: 'App ID (32-hex)' },
      { key: 'appCertificate', label: 'App Certificate (32-hex)', secret: true },
    ],
  },
  {
    id: 'smtp',
    title: 'SMTP Mail Server',
    fields: [
      { key: 'host', label: 'SMTP Host', placeholder: 'smtp.gmail.com' },
      { key: 'port', label: 'Port', placeholder: '587' },
      { key: 'user', label: 'User / Email' },
      { key: 'pass', label: 'Password / App Key', secret: true },
    ],
  },
  {
    id: 'fcm',
    title: 'Firebase Cloud Messaging (Push)',
    fields: [{ key: 'serverKey', label: 'FCM Server Key', secret: true }],
  },
  {
    id: 'googleOAuth',
    title: 'Google OAuth',
    fields: [
      { key: 'clientId', label: 'Client ID', placeholder: 'xxx.apps.googleusercontent.com' },
      { key: 'clientSecret', label: 'Client Secret', secret: true },
    ],
  },
  {
    id: 'endpoints',
    title: 'Base & Webhook URLs',
    fields: [
      { key: 'apiBaseUrl', label: 'API Base URL', placeholder: 'https://api.skp.app' },
      { key: 'webhookUrl', label: 'Webhook URL', placeholder: 'https://api.skp.app/webhooks' },
    ],
  },
];

export const ApiConfigSection: React.FC = () => {
  const { adminToken, logAudit, toast } = useAdmin();
  const [statuses, setStatuses] = useState<Record<string, ApiProviderStatus>>({});
  const [hasPersistentKey, setHasPersistentKey] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const loadVault = async () => {
    if (!adminToken) return;
    if (adminToken === 'demo-admin-session') {
      const demoMap: Record<string, ApiProviderStatus> = {};
      (['cloudinary', 'agora', 'smtp', 'fcm', 'googleOAuth', 'endpoints'] as const).forEach((p) => {
        demoMap[p] = {
          provider: p,
          configured: false,
          status: 'Not Configured',
          maskedPreview: '',
          lastTestedAt: '',
          lastMessage: 'Not Configured — set environment variables to connect.',
          updatedAt: new Date().toISOString(),
        };
      });
      setStatuses(demoMap);
      setHasPersistentKey(false);
      return;
    }
    try {
      const [res, fsDocs] = await Promise.all([
        apiRequest<{ providers: ApiProviderStatus[]; hasPersistentEncryptionKey: boolean }>('/api/admin/api-config', { token: adminToken }),
        loadApiConfigsFromFirestore().catch(() => []),
      ]);
      const map: Record<string, ApiProviderStatus> = {};
      res.providers.forEach((p) => (map[p.provider] = p));
      // Show stored Firestore encrypted preview hint if server vault is empty after restart (never fake Connected)
      fsDocs.forEach((docItem) => {
        const existing = map[docItem.provider];
        if (existing && !existing.configured && docItem.configured && docItem.maskedPreview) {
          map[docItem.provider] = {
            ...existing,
            maskedPreview: `${docItem.maskedPreview} (saved in Firestore — re-enter to test after restart)`,
            lastMessage: 'Encrypted envelope exists in Firestore apiConfigurations.',
            status: 'Not Configured',
          };
        }
      });
      setStatuses(map);
      setHasPersistentKey(res.hasPersistentEncryptionKey);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to load API vault.', 'error');
    }
  };

  useEffect(() => {
    loadVault();
  }, [adminToken]);

  const saveProvider = async (providerId: ApiProviderStatus['provider']) => {
    if (adminToken === 'demo-admin-session') {
      toast(`${providerId}: Not Configured. Set server environment variables to save encrypted keys.`, 'info');
      return;
    }
    setBusy(`save-${providerId}`);
    try {
      const res = await apiRequest<{ entry: ApiProviderStatus }>(`/api/admin/api-config/${providerId}`, {
        method: 'POST',
        token: adminToken,
        body: JSON.stringify({ fields: drafts[providerId] || {} }),
      });
      setStatuses((prev) => ({ ...prev, [providerId]: res.entry }));
      setDrafts((prev) => ({ ...prev, [providerId]: {} }));
      const synced = await saveApiConfigToFirestore(res.entry).catch(() => false);
      logAudit('SAVE_API_CONFIG', `apiConfigurations/${providerId}`, '', `${res.entry.status}${synced ? ' (Firestore synced)' : ''}`);
      toast(
        synced
          ? `Encrypted & saved ${providerId} to vault + Firestore (AES-256-GCM).`
          : `Encrypted & saved ${providerId} to server vault (AES-256-GCM).`,
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const testProvider = async (providerId: ApiProviderStatus['provider']) => {
    if (adminToken === 'demo-admin-session') {
      toast(`${providerId}: Not Configured.`, 'info');
      return;
    }
    setBusy(`test-${providerId}`);
    try {
      const res = await apiRequest<{ entry: ApiProviderStatus }>(`/api/admin/api-config/test/${providerId}`, {
        method: 'POST',
        token: adminToken,
      });
      setStatuses((prev) => ({ ...prev, [providerId]: res.entry }));
      toast(`${providerId}: ${res.entry.status}`, res.entry.status === 'Connected' || res.entry.status === 'Format Valid' ? 'success' : 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Connection test failed.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const testAll = async () => {
    if (adminToken === 'demo-admin-session') {
      toast('All providers are currently Not Configured.', 'info');
      return;
    }
    setBusy('test-all');
    try {
      const res = await apiRequest<{ providers: ApiProviderStatus[] }>('/api/admin/api-config/test-all', {
        method: 'POST',
        token: adminToken,
      });
      const map: Record<string, ApiProviderStatus> = {};
      res.providers.forEach((p) => (map[p.provider] = p));
      setStatuses(map);
      toast('Completed live connection tests for all providers.', 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Test all failed.', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={35}
        title="API Configuration"
        description="Server-side AES-256-GCM encrypted vault. Missing keys honestly show Not Configured (orange) — never faked."
        actions={
          <button type="button" onClick={testAll} disabled={busy === 'test-all'} className={btnPrimary}>
            <RefreshCw className="h-4 w-4" />
            <span>{busy === 'test-all' ? 'Testing…' : 'Test All Connections'}</span>
          </button>
        }
      />

      {!hasPersistentKey && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            <span className="font-mono">CONFIG_ENCRYPTION_KEY</span> is not set in environment secrets. Values are encrypted with an ephemeral in-memory AES-256-GCM key for this session. Add a persistent secret before deploying.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {PROVIDER_DEFS.map((def) => {
          const st = statuses[def.id];
          const statusLabel = st?.status || 'Not Configured';
          const statusTone =
            statusLabel === 'Connected'
              ? 'text-emerald-700 dark:text-emerald-400'
              : statusLabel === 'Error'
              ? 'text-rose-700 dark:text-rose-400'
              : 'text-amber-700 dark:text-amber-400';

          return (
            <Panel
              key={def.id}
              title={def.title}
              subtitle={st?.maskedPreview ? `Stored: ${st.maskedPreview}` : 'No credentials saved yet'}
              actions={<span className={`text-xs font-semibold ${statusTone}`}>{statusLabel}</span>}
            >
              <div className="space-y-3">
                {def.fields.map((f) => (
                  <Field key={f.key} label={f.label}>
                    <input
                      type={f.secret ? 'password' : 'text'}
                      autoComplete="off"
                      placeholder={f.placeholder || (st?.configured ? 'Enter new value to rotate…' : 'Not configured')}
                      value={drafts[def.id]?.[f.key] || ''}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [def.id]: { ...(prev[def.id] || {}), [f.key]: e.target.value },
                        }))
                      }
                      className={`${inputCls} font-mono text-xs`}
                    />
                  </Field>
                ))}
                {st?.lastMessage && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{st.lastMessage}</p>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" onClick={() => saveProvider(def.id)} disabled={busy === `save-${def.id}`} className={btnPrimary}>
                    Save Encrypted
                  </button>
                  <button type="button" onClick={() => testProvider(def.id)} disabled={busy === `test-${def.id}`} className={btnSecondary}>
                    {busy === `test-${def.id}` ? 'Testing…' : 'Test Connection'}
                  </button>
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
};
