/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ShieldOff } from 'lucide-react';
import { AdminLogin } from './components/AdminLogin';
import { AdminShell } from './components/AdminShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { UserShell } from './components/user/UserShell';
import type { SkpScreen } from './components/user/UserScreensA';
import { AdminProvider, useAdmin } from './context/AdminContext';
import { DEMO_KEYS, IS_DEMO_MODE, loadDemoState, saveDemoState } from './lib/demoMode';
import { loadUserProfileFromFirestore, signOutFirebase } from './lib/firebase';
import { ADMIN_SECTIONS, type SectionId, type UserRecord } from './types/admin';

const PATH_TO_SCREEN: Record<string, SkpScreen> = {
  '/': 'home',
  '/home': 'home',
  '/login': 'home',
  '/signup': 'home',
  '/create-post': 'create-post',
  '/upload-reel': 'upload-reel',
  '/shopping': 'shopping',
  '/gaming': 'gaming',
  '/reels': 'reels',
  '/messages': 'messages',
  '/chat': 'messages',
  '/notifications': 'notifications',
  '/profile': 'profile',
  '/wallet': 'profile',
  '/kyc': 'profile',
  '/settings': 'profile',
};

const SCREEN_TO_PATH: Record<SkpScreen, string> = {
  home: '/',
  'create-post': '/create-post',
  'upload-reel': '/upload-reel',
  shopping: '/shopping',
  gaming: '/gaming',
  reels: '/reels',
  messages: '/chat',
  notifications: '/notifications',
  profile: '/profile',
};

const ADMIN_SLUG_TO_SECTION: Record<string, SectionId> = {
  dashboard: 'dashboard',
  users: 'users',
  kyc: 'kyc',
  deposits: 'deposits',
  withdrawals: 'withdrawals',
  gaming: 'gaming',
  shopping: 'shopping',
  settings: 'branding',
  'api-config': 'apiConfig',
  'audit-logs': 'auditLogs',
};

function resolveAdminSection(slug: string): SectionId | null {
  if (ADMIN_SLUG_TO_SECTION[slug]) return ADMIN_SLUG_TO_SECTION[slug];
  return ADMIN_SECTIONS.some((s) => s.id === slug) ? (slug as SectionId) : null;
}

function AppRoutes() {
  const { adminToken, setActiveSection, users, setUsers, firebaseUser, toast } = useAdmin();
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    IS_DEMO_MODE ? loadDemoState<string | null>(DEMO_KEYS.currentUserId, null) : null,
  );

  // Persist signed-in user session locally when cloud auth is not configured
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    saveDemoState(DEMO_KEYS.currentUserId, currentUserId);
  }, [currentUserId]);

  // Automatically restore real signed-in Firebase user session across refreshes & devices
  useEffect(() => {
    if (!firebaseUser || currentUserId) return;
    loadUserProfileFromFirestore(firebaseUser.uid).then((profile) => {
      if (!profile) return;
      setUsers((prev) => {
        const exists = prev.some((u) => u.id === profile.id);
        return exists ? prev.map((u) => (u.id === profile.id ? profile : u)) : [profile, ...prev];
      });
      setCurrentUserId(profile.id);
    });
  }, [firebaseUser, currentUserId, setUsers]);

  const currentUser: UserRecord | null = currentUserId
    ? users.find((u) => u.id === currentUserId) || null
    : null;

  const navigate = (to: string, replace = false) => {
    if (replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    setPathname(to);
  };

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Redirect bare /admin612600 (with or without trailing slash) to /admin612600/login or /admin612600/dashboard
  useEffect(() => {
    if (pathname === '/admin612600' || pathname === '/admin612600/') {
      if (adminToken) {
        navigate('/admin612600/dashboard', true);
      } else if (!currentUser) {
        navigate('/admin612600/login', true);
      }
    }
  }, [pathname, adminToken, currentUser]);

  // Sync /admin612600/<slug> deep links to active Admin section
  useEffect(() => {
    const match = pathname.match(/^\/admin612600\/([^/]+)$/);
    if (match && match[1] !== 'login') {
      const resolved = resolveAdminSection(match[1]);
      if (resolved) {
        setActiveSection(resolved);
      }
    }
  }, [pathname, setActiveSection]);

  const isAdminLoginRoute = pathname === '/admin612600/login';
  const isAdminRoute = pathname === '/admin612600' || pathname.startsWith('/admin612600/');

  if (isAdminLoginRoute) {
    return (
      <AdminLogin
        onAuthenticated={() => navigate('/admin612600/dashboard', true)}
        onBackToApp={() => navigate('/')}
      />
    );
  }

  // Strictly protect ALL /admin612600/* routes (regular users get 403)
  if (isAdminRoute) {
    if (!adminToken && currentUser) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900 dark:bg-slate-900">
            <ShieldOff className="mx-auto h-10 w-10 text-rose-600" />
            <h1 className="font-display mt-4 text-xl font-bold text-slate-900 dark:text-white">
              403 — Access Forbidden
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Regular user accounts cannot access /admin612600.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-6 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 cursor-pointer"
            >
              Return to SKP Home
            </button>
          </div>
        </div>
      );
    }

    if (!adminToken) {
      return (
        <AdminLogin
          onAuthenticated={() => navigate('/admin612600/dashboard', true)}
          onBackToApp={() => navigate('/')}
        />
      );
    }

    return <AdminShell onOpenPortal={() => navigate('/')} />;
  }

  const activeScreen: SkpScreen = PATH_TO_SCREEN[pathname] || 'home';
  const initialAuthMode: 'login' | 'signup' = pathname === '/signup' ? 'signup' : 'login';

  return (
    <UserShell
      currentUser={currentUser}
      screen={activeScreen}
      initialAuthMode={initialAuthMode}
      onChangeScreen={(next) => navigate(SCREEN_TO_PATH[next])}
      onLogin={(user) => {
        setCurrentUserId(user.id);
        if (pathname === '/login' || pathname === '/signup' || !PATH_TO_SCREEN[pathname]) {
          navigate('/');
        }
      }}
      onLogout={(reason) => {
        setCurrentUserId(null);
        void signOutFirebase().catch(() => {});
        navigate('/login');
        if (reason) toast(reason, 'info');
      }}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AdminProvider>
        <AppRoutes />
        <PWAInstallBanner />
        <OfflineIndicator />
      </AdminProvider>
    </ErrorBoundary>
  );
}
