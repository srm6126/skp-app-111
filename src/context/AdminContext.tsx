import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import {
  DEFAULT_SETTINGS,
  DEFAULT_TEMPLATES,
  INITIAL_DEMO_BOOST_HISTORY,
  INITIAL_DEMO_DEPOSITS,
  INITIAL_DEMO_ERROR_LOGS,
  INITIAL_DEMO_FAQS,
  INITIAL_DEMO_GIFT_HISTORY,
  INITIAL_DEMO_GIFTS,
  INITIAL_DEMO_KYC,
  INITIAL_DEMO_LIVE_HISTORY,
  INITIAL_DEMO_LOGIN_HISTORY,
  INITIAL_DEMO_NOTIFICATIONS,
  INITIAL_DEMO_ORDERS,
  INITIAL_DEMO_POPUPS,
  INITIAL_DEMO_PRODUCTS,
  INITIAL_DEMO_REPORTS,
  INITIAL_DEMO_TICKETS,
  INITIAL_DEMO_USERS,
  INITIAL_DEMO_WITHDRAWALS,
} from '../data/defaults';
import {
  apiRequest,
  loadSettingsFromFirestore,
  PAGE_SIZE,
  saveSettingToFirestore,
  syncAdminBcryptHashToFirestore,
  writeAuditLogToFirestore,
} from '../lib/adminStore';
import { auth, db, isFirebaseAdminUser, testFirestoreConnection } from '../lib/firebase';
import type {
  AllAdminSettings,
  AuditLogRecord,
  BoostHistoryRecord,
  DepositRecord,
  ErrorLogRecord,
  FaqRecord,
  GiftHistoryRecord,
  GiftRecord,
  KycRecord,
  LiveHistoryRecord,
  LoginHistoryRecord,
  NotificationRecord,
  OrderRecord,
  PopupRecord,
  ProductRecord,
  SectionId,
  SupportTicketRecord,
  TemplateRecord,
  UserRecord,
  UserReportRecord,
  WithdrawalRecord,
} from '../types/admin';

interface AdminSessionUser {
  username: string;
  role: string;
}

interface ToastItem {
  id: string;
  message: string;
  kind: 'success' | 'error' | 'info';
}

interface AdminContextValue {
  // Navigation
  activeSection: SectionId;
  setActiveSection: (s: SectionId) => void;
  // Auth
  adminToken: string | null;
  adminUser: AdminSessionUser | null;
  setAdminSession: (token: string, user: AdminSessionUser) => void;
  queueAdminHashSync: (username: string, passwordHash: string) => Promise<void>;
  logoutAdmin: (reason?: string) => Promise<void>;
  firebaseUser: FirebaseUser | null;
  firebaseReady: boolean;
  firestoreConnected: boolean;
  // Theme
  darkMode: boolean;
  toggleDarkMode: () => void;
  // Settings
  settings: AllAdminSettings;
  updateSetting: <K extends keyof AllAdminSettings>(
    key: K,
    patch: Partial<AllAdminSettings[K]> | AllAdminSettings[K],
  ) => void;
  saveSectionNow: <K extends keyof AllAdminSettings>(key: K) => Promise<void>;
  replaceAllSettings: (next: AllAdminSettings) => void;
  // Operational data
  users: UserRecord[];
  setUsers: React.Dispatch<React.SetStateAction<UserRecord[]>>;
  deposits: DepositRecord[];
  setDeposits: React.Dispatch<React.SetStateAction<DepositRecord[]>>;
  withdrawals: WithdrawalRecord[];
  setWithdrawals: React.Dispatch<React.SetStateAction<WithdrawalRecord[]>>;
  kycRequests: KycRecord[];
  setKycRequests: React.Dispatch<React.SetStateAction<KycRecord[]>>;
  products: ProductRecord[];
  setProducts: React.Dispatch<React.SetStateAction<ProductRecord[]>>;
  orders: OrderRecord[];
  setOrders: React.Dispatch<React.SetStateAction<OrderRecord[]>>;
  gifts: GiftRecord[];
  setGifts: React.Dispatch<React.SetStateAction<GiftRecord[]>>;
  giftHistory: GiftHistoryRecord[];
  liveHistory: LiveHistoryRecord[];
  setLiveHistory: React.Dispatch<React.SetStateAction<LiveHistoryRecord[]>>;
  tickets: SupportTicketRecord[];
  setTickets: React.Dispatch<React.SetStateAction<SupportTicketRecord[]>>;
  reports: UserReportRecord[];
  setReports: React.Dispatch<React.SetStateAction<UserReportRecord[]>>;
  faqs: FaqRecord[];
  setFaqs: React.Dispatch<React.SetStateAction<FaqRecord[]>>;
  templates: TemplateRecord[];
  setTemplates: React.Dispatch<React.SetStateAction<TemplateRecord[]>>;
  notifications: NotificationRecord[];
  setNotifications: React.Dispatch<React.SetStateAction<NotificationRecord[]>>;
  popups: PopupRecord[];
  setPopups: React.Dispatch<React.SetStateAction<PopupRecord[]>>;
  boostHistory: BoostHistoryRecord[];
  auditLogs: AuditLogRecord[];
  errorLogs: ErrorLogRecord[];
  setErrorLogs: React.Dispatch<React.SetStateAction<ErrorLogRecord[]>>;
  loginHistory: LoginHistoryRecord[];
  setLoginHistory: React.Dispatch<React.SetStateAction<LoginHistoryRecord[]>>;
  // Helpers
  logAudit: (action: string, target: string, oldValue?: string, newValue?: string) => void;
  toast: (message: string, kind?: 'success' | 'error' | 'info') => void;
  lastActivityAt: number;
  resetActivityTimer: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminSessionUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [settings, setSettings] = useState<AllAdminSettings>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [lastActivityAt, setLastActivityAt] = useState<number>(Date.now());
  const pendingAdminHashRef = useRef<{ username: string; passwordHash: string } | null>(null);

  // Operational records (pre-populated for immediate usability; admin actions log to Firestore when signed in)
  const [users, setUsers] = useState<UserRecord[]>(INITIAL_DEMO_USERS);
  const [deposits, setDeposits] = useState<DepositRecord[]>(INITIAL_DEMO_DEPOSITS);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>(INITIAL_DEMO_WITHDRAWALS);
  const [kycRequests, setKycRequests] = useState<KycRecord[]>(INITIAL_DEMO_KYC);
  const [products, setProducts] = useState<ProductRecord[]>(INITIAL_DEMO_PRODUCTS);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_DEMO_ORDERS);
  const [gifts, setGifts] = useState<GiftRecord[]>(INITIAL_DEMO_GIFTS);
  const [giftHistory] = useState<GiftHistoryRecord[]>(INITIAL_DEMO_GIFT_HISTORY);
  const [liveHistory, setLiveHistory] = useState<LiveHistoryRecord[]>(INITIAL_DEMO_LIVE_HISTORY);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>(INITIAL_DEMO_TICKETS);
  const [reports, setReports] = useState<UserReportRecord[]>(INITIAL_DEMO_REPORTS);
  const [faqs, setFaqs] = useState<FaqRecord[]>(INITIAL_DEMO_FAQS);
  const [templates, setTemplates] = useState<TemplateRecord[]>(DEFAULT_TEMPLATES);
  const [notifications, setNotifications] = useState<NotificationRecord[]>(INITIAL_DEMO_NOTIFICATIONS);
  const [popups, setPopups] = useState<PopupRecord[]>(INITIAL_DEMO_POPUPS);
  const [boostHistory] = useState<BoostHistoryRecord[]>(INITIAL_DEMO_BOOST_HISTORY);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([
    {
      id: 'aud-init',
      actor: 'system',
      action: 'INITIALIZE_PANEL',
      target: 'adminSettings',
      oldValue: '',
      newValue: '35 sections loaded',
      ip: 'server',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [errorLogs, setErrorLogs] = useState<ErrorLogRecord[]>(INITIAL_DEMO_ERROR_LOGS);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryRecord[]>(INITIAL_DEMO_LOGIN_HISTORY);

  const toast = useCallback((message: string, kind: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Apply Tailwind dark class & dynamic CSS variables from Section 2 Branding & Theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.style.setProperty('--skp-primary', settings.branding.primaryPurple);
    document.documentElement.style.setProperty('--skp-accent', settings.branding.primaryPink);
  }, [settings.branding.primaryPurple, settings.branding.primaryPink]);

  const queueAdminHashSync = useCallback(
    async (username: string, passwordHash: string) => {
      pendingAdminHashRef.current = { username, passwordHash };
      if (isFirebaseAdminUser()) {
        const ok = await syncAdminBcryptHashToFirestore(username, passwordHash).catch(() => false);
        if (ok) {
          pendingAdminHashRef.current = null;
          toast('Admin bcrypt hash synced to Firestore /admins.', 'success');
        }
      }
    },
    [toast],
  );

  // Boot Firebase Auth & test Firestore connection once
  useEffect(() => {
    let unsubLive: (() => void) | null = null;
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setFirebaseReady(true);

      if (unsubLive) {
        unsubLive();
        unsubLive = null;
      }

      if (u && isFirebaseAdminUser()) {
        // Reload all adminSettings (including private sections) once Google Admin signs in
        loadSettingsFromFirestore().then((loaded) => {
          if (Object.keys(loaded).length > 0) {
            setSettings((prev) => ({ ...prev, ...loaded }));
          }
        });
        // Flush any queued bcrypt hash created during first-run setup
        if (pendingAdminHashRef.current) {
          const pending = pendingAdminHashRef.current;
          syncAdminBcryptHashToFirestore(pending.username, pending.passwordHash)
            .then((ok) => {
              if (ok) {
                pendingAdminHashRef.current = null;
                toast('Admin bcrypt hash synced to Firestore /admins.', 'success');
              }
            })
            .catch(() => {});
        }
        // Free-tier rule: onSnapshot ONLY for chat and live
        const liveQ = query(collection(db, 'liveHistory'), orderBy('createdAt', 'desc'), limit(PAGE_SIZE));
        unsubLive = onSnapshot(
          liveQ,
          (snap) => {
            if (snap.empty) return;
            const rows: LiveHistoryRecord[] = [];
            snap.forEach((d) => {
              const data = d.data() as {
                title?: string;
                status?: string;
                payload?: Record<string, unknown>;
                createdAt?: string;
              };
              const p = data.payload || {};
              rows.push({
                id: d.id,
                hostName: String(p.hostName || 'Host'),
                title: String(data.title || p.title || 'Live Session'),
                peakViewers: Number(p.peakViewers) || 0,
                giftCoins: Number(p.giftCoins) || 0,
                durationMinutes: Number(p.durationMinutes) || 0,
                status: (data.status === 'Live' || data.status === 'Terminated' ? data.status : 'Ended'),
                createdAt: String(data.createdAt || new Date().toISOString()),
              });
            });
            setLiveHistory(rows);
          },
          () => {
            // Keep existing local liveHistory if listener cannot read
          },
        );
      }
    });
    testFirestoreConnection().then((res) => setFirestoreConnected(res.ok));
    loadSettingsFromFirestore().then((loaded) => {
      if (Object.keys(loaded).length > 0) {
        setSettings((prev) => ({ ...prev, ...loaded }));
        if (loaded.branding && typeof loaded.branding.darkModeDefault === 'boolean') {
          setDarkMode(loaded.branding.darkModeDefault);
        }
      }
    });

    // Public real-time settings sync (filtered by isPublic == true per Firestore rules)
    const publicSettingsQ = query(collection(db, 'adminSettings'), where('isPublic', '==', true));
    const unsubPublicSettings = onSnapshot(
      publicSettingsQ,
      (snap) => {
        if (snap.empty) return;
        const patch: Partial<AllAdminSettings> = {};
        snap.forEach((d) => {
          const docData = d.data() as { sectionId?: keyof AllAdminSettings; isPublic?: boolean; data?: Record<string, unknown> };
          if (docData.isPublic && docData.sectionId && docData.data) {
            (patch as Record<string, unknown>)[docData.sectionId] = docData.data;
          }
        });
        if (Object.keys(patch).length > 0) {
          setSettings((prev) => ({ ...prev, ...patch }));
        }
      },
      () => {},
    );

    return () => {
      unsub();
      unsubPublicSettings();
      if (unsubLive) unsubLive();
    };
  }, [toast]);

  const setAdminSession = useCallback((token: string, user: AdminSessionUser) => {
    setAdminToken(token);
    setAdminUser(user);
    setLastActivityAt(Date.now());
    setLoginHistory((prev) => [
      {
        id: `lgn-${Date.now()}`,
        user: user.username,
        device: 'Browser Session',
        ip: 'active-client',
        status: 'Success',
        createdAt: new Date().toISOString(),
      },
      ...prev.slice(0, 99),
    ]);
  }, []);

  const logoutAdmin = useCallback(
    async (reason?: string) => {
      if (adminToken) {
        try {
          await apiRequest('/api/admin/auth/logout', { method: 'POST', token: adminToken });
        } catch {
          // Ignore network error during logout cleanup
        }
      }
      setAdminToken(null);
      setAdminUser(null);
      if (reason) toast(reason, 'info');
    },
    [adminToken, toast],
  );

  // Real Section 26 Auto Logout inactivity & background tab enforcement
  const resetActivityTimer = useCallback(() => {
    setLastActivityAt(Date.now());
  }, []);

  useEffect(() => {
    if (!adminToken || !settings.session.autoLogoutEnable) return;
    const onActivity = () => setLastActivityAt(Date.now());
    const events: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }));

    let hiddenAt: number | null = null;
    const onVis = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
      } else if (hiddenAt) {
        const bgMs = Math.max(1, settings.session.backgroundInactivityTimeoutMinutes) * 60 * 1000;
        if (Date.now() - hiddenAt >= bgMs) {
          logoutAdmin('Logged out automatically after background inactivity.');
        }
        hiddenAt = null;
      }
    };
    document.addEventListener('visibilitychange', onVis);

    const interval = window.setInterval(() => {
      const limitMs = Math.max(1, settings.session.inactivityTimeoutMinutes) * 60 * 1000;
      if (Date.now() - lastActivityAt >= limitMs) {
        logoutAdmin('Logged out automatically due to inactivity.');
      }
    }, 30000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onActivity));
      document.removeEventListener('visibilitychange', onVis);
      window.clearInterval(interval);
    };
  }, [
    adminToken,
    lastActivityAt,
    logoutAdmin,
    settings.session.autoLogoutEnable,
    settings.session.backgroundInactivityTimeoutMinutes,
    settings.session.inactivityTimeoutMinutes,
  ]);

  const logAudit = useCallback(
    (action: string, target: string, oldValue = '', newValue = '') => {
      const entry: AuditLogRecord = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actor: adminUser?.username || 'admin',
        action,
        target,
        oldValue,
        newValue,
        ip: 'web-admin',
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev.slice(0, 299)]);
      writeAuditLogToFirestore(entry).catch(() => {
        // Non-blocking audit sync when Firebase Auth admin isn't signed in yet
      });
    },
    [adminUser?.username],
  );

  const updateSetting = useCallback(
    <K extends keyof AllAdminSettings>(
      key: K,
      patch: Partial<AllAdminSettings[K]> | AllAdminSettings[K],
    ) => {
      setSettings((prev) => ({
        ...prev,
        [key]: { ...prev[key], ...patch },
      }));
      if (key === 'branding' && 'darkModeDefault' in (patch as Record<string, unknown>)) {
        setDarkMode(Boolean((patch as { darkModeDefault?: boolean }).darkModeDefault));
      }
    },
    [],
  );

  const saveSectionNow = useCallback(
    async <K extends keyof AllAdminSettings>(key: K) => {
      const actor = adminUser?.username || 'admin';
      try {
        const res = await saveSettingToFirestore(key, settings[key], actor);
        logAudit('SAVE_SETTINGS', `adminSettings/${key}`, '', res.syncedToFirestore ? 'Firestore synced' : 'Local state updated');
        if (key === 'security' && adminToken) {
          await apiRequest('/api/admin/auth/security-policy', {
            method: 'POST',
            token: adminToken,
            body: JSON.stringify({
              loginAttemptLimit: settings.security.loginAttemptLimit,
              lockoutMinutes: settings.security.lockoutMinutes,
              sessionTimeoutMinutes: settings.security.sessionTimeoutMinutes,
            }),
          });
        }
        toast(
          res.syncedToFirestore
            ? `Saved ${key} to Firestore adminSettings.`
            : `Saved ${key} in active session. Sign in with Google Admin to sync to Firestore.`,
          'success',
        );
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
      }
    },
    [adminToken, adminUser?.username, logAudit, settings, toast],
  );

  const replaceAllSettings = useCallback(
    (next: AllAdminSettings) => {
      setSettings(next);
      logAudit('IMPORT_SETTINGS', 'adminSettings', '', 'Imported JSON snapshot');
      toast('Imported settings JSON into active configuration.', 'success');
    },
    [logAudit, toast],
  );

  const toggleDarkMode = useCallback(() => setDarkMode((d) => !d), []);

  return (
    <AdminContext.Provider
      value={{
        activeSection,
        setActiveSection,
        adminToken,
        adminUser,
        setAdminSession,
        queueAdminHashSync,
        logoutAdmin,
        firebaseUser,
        firebaseReady,
        firestoreConnected,
        darkMode,
        toggleDarkMode,
        settings,
        updateSetting,
        saveSectionNow,
        replaceAllSettings,
        users,
        setUsers,
        deposits,
        setDeposits,
        withdrawals,
        setWithdrawals,
        kycRequests,
        setKycRequests,
        products,
        setProducts,
        orders,
        setOrders,
        gifts,
        setGifts,
        giftHistory,
        liveHistory,
        setLiveHistory,
        tickets,
        setTickets,
        reports,
        setReports,
        faqs,
        setFaqs,
        templates,
        setTemplates,
        notifications,
        setNotifications,
        popups,
        setPopups,
        boostHistory,
        auditLogs,
        errorLogs,
        setErrorLogs,
        loginHistory,
        setLoginHistory,
        logAudit,
        toast,
        lastActivityAt,
        resetActivityTimer,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[60] flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg border px-4 py-2.5 text-sm font-medium shadow-sm transition-all ${
              t.kind === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200'
                : t.kind === 'info'
                ? 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AdminContext.Provider>
  );
};

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
