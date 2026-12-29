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
import { DEMO_KEYS, IS_DEMO_MODE, loadDemoState, saveDemoState } from '../lib/demoMode';
import { auth, db, isFirebaseAdminUser, testFirestoreConnection } from '../lib/firebase';
import { checkAndRunMigrations } from '../lib/migrations';
import {
  clearSeedMediaLocal,
  generateSeedBundle,
  isSeedDone,
  loadSeedPostsFromLocal,
  loadSeedReelsFromLocal,
  saveSeedMediaToLocal,
  setSeedDoneFlag,
  syncSeedBundleToFirestore,
} from '../lib/seedData';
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
  // Seed management (Admin Panel → Settings)
  seedVersionTick: number;
  seedCounts: { female: number; male: number; posts: number; reels: number; live: number };
  seedCommunityData: (force?: boolean) => Promise<void>;
  clearSeededData: () => void;
  reseedCommunityData: () => Promise<void>;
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
  const [firestoreConnected, setFirestoreConnected] = useState(!IS_DEMO_MODE);
  const [darkMode, setDarkMode] = useState(() =>
    IS_DEMO_MODE ? loadDemoState<boolean>(DEMO_KEYS.darkMode, false) : false,
  );
  const [settings, setSettings] = useState<AllAdminSettings>(() =>
    IS_DEMO_MODE
      ? { ...DEFAULT_SETTINGS, ...loadDemoState<Partial<AllAdminSettings>>(DEMO_KEYS.settings, {}) }
      : DEFAULT_SETTINGS,
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [seedVersionTick, setSeedVersionTick] = useState(0);
  const [lastActivityAt, setLastActivityAt] = useState<number>(Date.now());
  const pendingAdminHashRef = useRef<{ username: string; passwordHash: string } | null>(null);

  // Operational records (persisted in localStorage in Demo Mode; synced to Firestore when configured)
  const [users, setUsers] = useState<UserRecord[]>(() =>
    IS_DEMO_MODE ? loadDemoState<UserRecord[]>(DEMO_KEYS.users, INITIAL_DEMO_USERS) : INITIAL_DEMO_USERS,
  );
  const [deposits, setDeposits] = useState<DepositRecord[]>(() =>
    IS_DEMO_MODE ? loadDemoState<DepositRecord[]>(DEMO_KEYS.deposits, INITIAL_DEMO_DEPOSITS) : INITIAL_DEMO_DEPOSITS,
  );
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>(() =>
    IS_DEMO_MODE
      ? loadDemoState<WithdrawalRecord[]>(DEMO_KEYS.withdrawals, INITIAL_DEMO_WITHDRAWALS)
      : INITIAL_DEMO_WITHDRAWALS,
  );
  const [kycRequests, setKycRequests] = useState<KycRecord[]>(() =>
    IS_DEMO_MODE ? loadDemoState<KycRecord[]>(DEMO_KEYS.kyc, INITIAL_DEMO_KYC) : INITIAL_DEMO_KYC,
  );
  const [products, setProducts] = useState<ProductRecord[]>(() =>
    IS_DEMO_MODE ? loadDemoState<ProductRecord[]>(DEMO_KEYS.products, INITIAL_DEMO_PRODUCTS) : INITIAL_DEMO_PRODUCTS,
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    IS_DEMO_MODE ? loadDemoState<OrderRecord[]>(DEMO_KEYS.orders, INITIAL_DEMO_ORDERS) : INITIAL_DEMO_ORDERS,
  );
  const [gifts, setGifts] = useState<GiftRecord[]>(INITIAL_DEMO_GIFTS);
  const [giftHistory] = useState<GiftHistoryRecord[]>(INITIAL_DEMO_GIFT_HISTORY);
  const [liveHistory, setLiveHistory] = useState<LiveHistoryRecord[]>(INITIAL_DEMO_LIVE_HISTORY);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>(() =>
    IS_DEMO_MODE ? loadDemoState<SupportTicketRecord[]>(DEMO_KEYS.tickets, INITIAL_DEMO_TICKETS) : INITIAL_DEMO_TICKETS,
  );
  const [reports, setReports] = useState<UserReportRecord[]>(() =>
    IS_DEMO_MODE ? loadDemoState<UserReportRecord[]>(DEMO_KEYS.reports, INITIAL_DEMO_REPORTS) : INITIAL_DEMO_REPORTS,
  );
  const [faqs, setFaqs] = useState<FaqRecord[]>(INITIAL_DEMO_FAQS);
  const [templates, setTemplates] = useState<TemplateRecord[]>(DEFAULT_TEMPLATES);
  const [notifications, setNotifications] = useState<NotificationRecord[]>(() =>
    IS_DEMO_MODE
      ? loadDemoState<NotificationRecord[]>(DEMO_KEYS.notifications, INITIAL_DEMO_NOTIFICATIONS)
      : INITIAL_DEMO_NOTIFICATIONS,
  );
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

  // Persist demo state to localStorage when Demo Mode is active
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.darkMode, darkMode);
  }, [darkMode]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.settings, settings);
  }, [settings]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.users, users);
  }, [users]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.deposits, deposits);
  }, [deposits]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.withdrawals, withdrawals);
  }, [withdrawals]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.kyc, kycRequests);
  }, [kycRequests]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.products, products);
  }, [products]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.orders, orders);
  }, [orders]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.tickets, tickets);
  }, [tickets]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.reports, reports);
  }, [reports]);
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.notifications, notifications);
  }, [notifications]);

  const seedCommunityData = useCallback(
    async (force = false) => {
      if (!force && isSeedDone() && users.filter((u) => u.isSeeded).length >= 90) {
        toast('Community seed data is already loaded.', 'info');
        return;
      }
      const bundle = generateSeedBundle();
      setUsers((prev) => {
        const realUsers = prev.filter((u) => !u.isSeeded);
        const existingIds = new Set(realUsers.map((u) => u.id));
        const mergedSeeded = bundle.allUsers.filter((u) => !existingIds.has(u.id));
        return [...realUsers, ...mergedSeeded];
      });
      setLiveHistory((prev) => {
        const nonSeeded = prev.filter((l) => !l.id.startsWith('seed-live-'));
        return [...bundle.liveStreams, ...nonSeeded];
      });
      saveSeedMediaToLocal(bundle.posts, bundle.reels);
      setSeedDoneFlag(true);
      setSeedVersionTick((t) => t + 1);
      await syncSeedBundleToFirestore(bundle).catch(() => {});
      toast(
        `Seeded ${bundle.femaleUsers.length} female users, ${bundle.maleUsers.length} male users, ${bundle.posts.length} posts, ${bundle.reels.length} reels, and ${bundle.liveStreams.length} live streams.`,
        'success',
      );
    },
    [users, toast],
  );

  const clearSeededData = useCallback(() => {
    setUsers((prev) => prev.filter((u) => !u.isSeeded));
    setLiveHistory((prev) => prev.filter((l) => !l.id.startsWith('seed-live-')));
    clearSeedMediaLocal();
    setSeedVersionTick((t) => t + 1);
    toast('Cleared seeded community data. Real user accounts were preserved.', 'info');
  }, [toast]);

  const reseedCommunityData = useCallback(async () => {
    clearSeedMediaLocal();
    const bundle = generateSeedBundle();
    setUsers((prev) => {
      const realUsers = prev.filter((u) => !u.isSeeded);
      return [...realUsers, ...bundle.allUsers];
    });
    setLiveHistory((prev) => {
      const nonSeeded = prev.filter((l) => !l.id.startsWith('seed-live-'));
      return [...bundle.liveStreams, ...nonSeeded];
    });
    saveSeedMediaToLocal(bundle.posts, bundle.reels);
    setSeedDoneFlag(true);
    setSeedVersionTick((t) => t + 1);
    await syncSeedBundleToFirestore(bundle).catch(() => {});
    toast(
      `Re-seeded ${bundle.femaleUsers.length} female users, ${bundle.maleUsers.length} male users, ${bundle.posts.length} posts, ${bundle.reels.length} reels, and ${bundle.liveStreams.length} live streams.`,
      'success',
    );
  }, [toast]);

  // Automatic idempotent seed on first load when fewer than 5 seeded users exist
  const autoSeedRanRef = useRef(false);
  useEffect(() => {
    if (autoSeedRanRef.current) return;
    autoSeedRanRef.current = true;
    const seededUsersCount = users.filter((u) => u.isSeeded).length;
    if (!isSeedDone() || seededUsersCount < 5 || loadSeedPostsFromLocal().length < 5) {
      const bundle = generateSeedBundle();
      setUsers((prev) => {
        const realUsers = prev.filter((u) => !u.isSeeded);
        const existingIds = new Set(realUsers.map((u) => u.id));
        return [...realUsers, ...bundle.allUsers.filter((u) => !existingIds.has(u.id))];
      });
      setLiveHistory((prev) => {
        const nonSeeded = prev.filter((l) => !l.id.startsWith('seed-live-'));
        return [...bundle.liveStreams, ...nonSeeded];
      });
      saveSeedMediaToLocal(bundle.posts, bundle.reels);
      setSeedDoneFlag(true);
      setSeedVersionTick((t) => t + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const seedCounts = {
    female: users.filter((u) => u.isSeeded && u.gender === 'Female').length,
    male: users.filter((u) => u.isSeeded && u.gender === 'Male').length,
    posts: loadSeedPostsFromLocal().length,
    reels: loadSeedReelsFromLocal().length,
    live: liveHistory.filter((l) => l.id.startsWith('seed-live-')).length,
  };

  // Boot Firebase Auth & test Firestore connection once (skipped completely in Demo Mode)
  useEffect(() => {
    if (IS_DEMO_MODE || !auth || !db) {
      setFirebaseReady(true);
      setFirestoreConnected(false);
      return;
    }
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
        // Safely check schemaVersion and apply any pending additive migrations (admin only)
        void checkAndRunMigrations(u.email || 'admin').catch(() => {});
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
    void checkAndRunMigrations('startup').catch(() => {});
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
      if (adminToken && adminToken !== 'demo-admin-session') {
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
        if (key === 'security' && adminToken && adminToken !== 'demo-admin-session') {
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
        seedVersionTick,
        seedCounts,
        seedCommunityData,
        clearSeededData,
        reseedCommunityData,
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
