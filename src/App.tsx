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
import { UserShell } from './components/user/UserShell';
import type { SkpScreen } from './components/user/UserScreensA';
import { AdminProvider, useAdmin } from './context/AdminContext';
import { loadUserProfileFromFirestore, signOutFirebase } from './lib/firebase';
import { ADMIN_SECTIONS, type SectionId, type UserRecord } from './types/admin';

const PATH_TO_SCREEN: Record<string, SkpScreen> = {
  '/': 'home',
  '/home': 'home',
  '/create-post': 'create-post',
  '/upload-reel': 'upload-reel',
  '/shopping': 'shopping',
  '/gaming': 'gaming',
  '/reels': 'reels',
  '/messages': 'messages',
  '/notifications': 'notifications',
  '/profile': 'profile',
};

const SCREEN_TO_PATH: Record<SkpScreen, string> = {
  home: '/home',
  'create-post': '/create-post',
  'upload-reel': '/upload-reel',
  shopping: '/shopping',
  gaming: '/gaming',
  reels: '/reels',
  messages: '/messages',
  notifications: '/notifications',
  profile: '/profile',
};

function AppRoutes() {
  const { adminToken, setActiveSection, users, setUsers, firebaseUser, toast } = useAdmin();
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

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

  const navigate = (to: string) => {
    window.history.pushState({}, '', to);
    setPathname(to);
  };

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Support both /admin6126 and /admin612600 section deep links
  useEffect(() => {
    const match = pathname.match(/^\/admin6126(?:00)?\/([^/]+)$/);
    if (match && match[1] !== 'login') {
      const candidate = match[1] as SectionId;
      if (ADMIN_SECTIONS.some((s) => s.id === candidate)) {
        setActiveSection(candidate);
      }
    }
  }, [pathname, setActiveSection]);

  const isShortAdminLogin = pathname === '/admin6126/login';
  const isLongAdminLogin = pathname === '/admin612600/login';
  const isAdminLoginRoute = isShortAdminLogin || isLongAdminLogin;
  const isAdminRoute =
    pathname === '/admin6126' ||
    pathname.startsWith('/admin6126/') ||
    pathname === '/admin612600' ||
    pathname.startsWith('/admin612600/');

  const preferredAdminHome = pathname.startsWith('/admin612600') ? '/admin612600' : '/admin6126';

  if (isAdminLoginRoute) {
    return (
      <AdminLogin
        onAuthenticated={() => navigate(preferredAdminHome)}
        onBackToApp={() => navigate('/')}
      />
    );
  }

  // Strictly protect ALL /admin6126/* and /admin612600/* routes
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
              সাধারণ ইউজার অ্যাকাউন্ট দিয়ে Admin Panel-এ প্রবেশ করা যাবে না।
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-6 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 cursor-pointer"
            >
              SKP হোমে ফিরে যান
            </button>
          </div>
        </div>
      );
    }

    if (!adminToken) {
      return (
        <AdminLogin
          onAuthenticated={() => navigate(preferredAdminHome)}
          onBackToApp={() => navigate('/')}
        />
      );
    }

    return <AdminShell onOpenPortal={() => navigate('/')} />;
  }

  const activeScreen: SkpScreen = PATH_TO_SCREEN[pathname] || 'home';

  return (
    <UserShell
      currentUser={currentUser}
      screen={activeScreen}
      onChangeScreen={(next) => navigate(SCREEN_TO_PATH[next])}
      onLogin={(user) => {
        setCurrentUserId(user.id);
        if (pathname === '/' || !PATH_TO_SCREEN[pathname]) {
          navigate('/home');
        }
      }}
      onLogout={(reason) => {
        setCurrentUserId(null);
        void signOutFirebase().catch(() => {});
        navigate('/');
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
        <OfflineIndicator />
      </AdminProvider>
    </ErrorBoundary>
  );
}
