import React, { useEffect, useState } from 'react';
import {
  Bell,
  Download,
  Film,
  Gamepad2,
  Home,
  LogOut,
  MessageCircle,
  Moon,
  ShieldAlert,
  ShoppingBag,
  Sun,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { loadSeedPostsFromLocal, loadSeedReelsFromLocal } from '../../lib/seedData';
import type { ReelRecord, UserRecord } from '../../types/admin';
import { PWAInstallButton } from '../PWAInstallButton';
import { UserAuthScreen } from './UserAuthScreen';
import {
  ChatScreen,
  CreatePostScreen,
  HomeScreen,
  INITIAL_CONVERSATIONS,
  INITIAL_POSTS,
  INITIAL_REELS,
  INITIAL_THREADS,
  ReelsScreen,
  SKP_HEADER_GRADIENT,
  SKP_ICON,
  UploadReelScreen,
  type ChatConversation,
  type ChatMessage,
  type ChatPeer,
  type FeedPost,
  type SkpScreen,
} from './UserScreensA';
import {
  GamingScreen,
  INITIAL_APP_NOTIFS,
  NotificationsScreen,
  ProfileScreen,
  ShoppingScreen,
  type AppNotif,
} from './UserScreensB';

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

interface UserShellProps {
  currentUser: UserRecord | null;
  onLogin: (user: UserRecord) => void;
  onLogout: (reason?: string) => void;
  screen?: SkpScreen;
  onChangeScreen?: (s: SkpScreen) => void;
  initialAuthMode?: 'login' | 'signup';
}

export const UserShell: React.FC<UserShellProps> = ({
  currentUser,
  onLogin,
  onLogout,
  screen: controlledScreen,
  onChangeScreen,
  initialAuthMode = 'login',
}) => {
  const { settings, setUsers, popups, toast, darkMode, toggleDarkMode, seedVersionTick } = useAdmin();
  const [localScreen, setLocalScreen] = useState<SkpScreen>('home');
  const [posts, setPosts] = useState<FeedPost[]>(() => {
    const seeded = loadSeedPostsFromLocal();
    return seeded.length > 0 ? seeded : INITIAL_POSTS;
  });
  const [reels, setReels] = useState<ReelRecord[]>(() => {
    const seeded = loadSeedReelsFromLocal();
    return seeded.length > 0 ? seeded : INITIAL_REELS;
  });
  useEffect(() => {
    const seededPosts = loadSeedPostsFromLocal();
    const seededReels = loadSeedReelsFromLocal();
    setPosts(seededPosts.length > 0 ? seededPosts : INITIAL_POSTS);
    setReels(seededReels.length > 0 ? seededReels : INITIAL_REELS);
  }, [seedVersionTick]);
  const [conversations, setConversations] = useState<ChatConversation[]>(INITIAL_CONVERSATIONS);
  const [threads, setThreads] = useState<Record<string, ChatMessage[]>>(INITIAL_THREADS);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [appNotifs, setAppNotifs] = useState<AppNotif[]>(INITIAL_APP_NOTIFS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dismissedPopupId, setDismissedPopupId] = useState<string | null>(null);
  const [lastActive, setLastActive] = useState(() => Date.now());

  const screen = controlledScreen ?? localScreen;
  const navigateScreen = (next: SkpScreen) => {
    setMenuOpen(false);
    if (next !== 'messages') {
      setActiveConvId(null);
    }
    if (onChangeScreen) {
      onChangeScreen(next);
    } else {
      setLocalScreen(next);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Direct Message Router: opens the EXACT conversation for the clicked author/peer
  const openChatWith = (peer: ChatPeer) => {
    const targetConvId = `c-${peer.id}`;
    setConversations((prev) => {
      const existing = prev.find((c) => c.peerId === peer.id || c.id === targetConvId);
      if (existing) {
        return prev.map((c) => (c.id === existing.id ? { ...c, unread: 0 } : c));
      }
      const created: ChatConversation = {
        id: targetConvId,
        peerId: peer.id,
        name: peer.name,
        last: 'Started a direct conversation',
        time: 'Now',
        unread: 0,
        online: true,
        initials: peer.initials,
      };
      return [created, ...prev];
    });
    setActiveConvId(targetConvId);
    if (onChangeScreen) {
      onChangeScreen('messages');
    } else {
      setLocalScreen('messages');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const pushMessageNotif = (fromName: string, preview: string) => {
    setAppNotifs((prev) => [
      {
        id: `n-${Date.now()}`,
        cat: 'All',
        text: `${preview} (${fromName})`,
        time: 'Now',
        unread: true,
        color: 'text-[#7C3AED]',
        dot: 'bg-[#EC4899]',
      },
      ...prev.slice(0, 40),
    ]);
  };

  // Enforce Section 26 Auto Logout on regular user sessions too
  useEffect(() => {
    if (!currentUser || !settings.session.autoLogoutEnable) return;
    const bump = () => setLastActive(Date.now());
    const events: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));

    const timer = window.setInterval(() => {
      const limitMs = Math.max(1, settings.session.inactivityTimeoutMinutes) * 60 * 1000;
      if (Date.now() - lastActive >= limitMs) {
        onLogout('You were signed out automatically due to inactivity.');
      }
    }, 30000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, bump));
      window.clearInterval(timer);
    };
  }, [currentUser, lastActive, onLogout, settings.session.autoLogoutEnable, settings.session.inactivityTimeoutMinutes]);

  const m = settings.maintenance;
  const b = settings.branding;

  // Maintenance mode blocks ALL regular users immediately
  if (m.maintenanceMode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FDF2F8] p-6 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
            <Wrench className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            {b.appName} is under maintenance
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{m.maintenanceMessage}</p>
          {m.maintenanceEndTime && (
            <p className="mt-2 font-mono text-xs text-slate-500">Expected return: {m.maintenanceEndTime}</p>
          )}
        </div>
      </div>
    );
  }

  // Force Update blocks old versions
  if (m.forceUpdateEnable && isVersionBelow(CLIENT_VERSION, m.minAppVersion)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FDF2F8] p-6 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
            <Download className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            Update Required
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Version {CLIENT_VERSION} is outdated. Please upgrade to v{m.latestAppVersion} to continue using {b.appName}.
          </p>
          <p className="mt-2 text-xs text-slate-500">{m.changelog}</p>
          <a
            href={m.updateUrl || '#'}
            className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            Update Now
          </a>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <UserAuthScreen onLogin={onLogin} initialMode={initialAuthMode} />;
  }

  if (currentUser.status === 'Banned') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FDF2F8] p-6 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900 dark:bg-slate-900">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            Account Suspended / Banned
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your account reached {currentUser.warnings} safety warnings and has been automatically banned under community rules.
          </p>
          <button
            type="button"
            onClick={() => onLogout()}
            className="mt-5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 cursor-pointer"
          >
            Return to Sign In
          </button>
        </div>
      </div>
    );
  }

  const updateCurrentUser = (patch: Partial<UserRecord>) => {
    const updated = { ...patch, updatedAt: new Date().toISOString() };
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? { ...u, ...updated } : u)));
  };

  const isFemale = currentUser.gender === 'Female';
  const unreadNotifs = appNotifs.filter((n) => n.unread).length;
  const unreadMsgCount = conversations.reduce((s, c) => s + c.unread, 0);

  // EXACT gender-separated bottom navigation:
  // Female: Home · Shopping · Gaming · Reels · Profile
  // Male:   Home · Message  · Gaming · Reels · Profile (NO Shopping!)
  const bottomNav: { id: SkpScreen; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = isFemale
    ? [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'shopping', label: 'Shopping', icon: ShoppingBag },
        { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
        { id: 'reels', label: 'Reels', icon: Film },
        { id: 'profile', label: 'Profile', icon: UserIcon },
      ]
    : [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'messages', label: 'Message', icon: MessageCircle, badge: unreadMsgCount },
        { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
        { id: 'reels', label: 'Reels', icon: Film },
        { id: 'profile', label: 'Profile', icon: UserIcon },
      ];

  const activePopup = popups.find((p) => p.active && p.id !== dismissedPopupId);
  const showBottomNav = screen !== 'create-post' && screen !== 'upload-reel';

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F3E8FF] via-[#FDF2F8] to-[#FCE7F3] text-slate-900 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 dark:text-slate-100">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[480px] flex-col overflow-x-hidden bg-[#FDF2F8] shadow-xl dark:bg-slate-950">
        <main className={`flex-1 ${showBottomNav ? 'pb-16' : ''}`}>
          {screen === 'home' && (
            <HomeScreen
              user={currentUser}
              updateUser={updateCurrentUser}
              onNavigate={navigateScreen}
              onOpenChatWith={openChatWith}
              onOpenMenu={() => setMenuOpen(true)}
              unreadNotifs={unreadNotifs}
              posts={posts}
              setPosts={setPosts}
            />
          )}

          {screen === 'create-post' && (
            <CreatePostScreen
              user={currentUser}
              updateUser={updateCurrentUser}
              onBack={() => navigateScreen('home')}
              onPublish={(newPost) => setPosts((prev) => [newPost, ...prev])}
            />
          )}

          {screen === 'upload-reel' && (
            <UploadReelScreen
              user={currentUser}
              updateUser={updateCurrentUser}
              onBack={() => navigateScreen('reels')}
              onPublished={(newReel) => {
                setReels((prev) => [newReel, ...prev]);
                navigateScreen('reels');
              }}
            />
          )}

          {screen === 'shopping' && (
            <ShoppingScreen
              user={currentUser}
              updateUser={updateCurrentUser}
              onBack={() => navigateScreen('home')}
            />
          )}

          {screen === 'gaming' && <GamingScreen onBack={() => navigateScreen('home')} />}

          {screen === 'reels' && (
            <ReelsScreen
              user={currentUser}
              reels={reels}
              setReels={setReels}
              onBack={() => navigateScreen('home')}
              onOpenUpload={() => navigateScreen('upload-reel')}
              onOpenChatWith={openChatWith}
            />
          )}

          {screen === 'messages' && (
            <ChatScreen
              user={currentUser}
              updateUser={updateCurrentUser}
              conversations={conversations}
              setConversations={setConversations}
              threads={threads}
              setThreads={setThreads}
              activeConvId={activeConvId}
              setActiveConvId={setActiveConvId}
              onNewMessageNotif={pushMessageNotif}
            />
          )}

          {screen === 'notifications' && (
            <NotificationsScreen
              items={appNotifs}
              setItems={setAppNotifs}
              onBack={() => navigateScreen('home')}
            />
          )}

          {screen === 'profile' && (
            <ProfileScreen
              user={currentUser}
              updateUser={updateCurrentUser}
              posts={posts}
              reels={reels}
              onBack={() => navigateScreen('home')}
              onLogout={() => {
                onLogout();
                toast('Signed out safely.');
              }}
              onNavigateMessage={() => navigateScreen('messages')}
              onOpenShoppingOrders={() => navigateScreen(isFemale ? 'shopping' : 'profile')}
              darkMode={darkMode}
              toggleDarkMode={toggleDarkMode}
            />
          )}
        </main>

        {/* Exact Sticky Bottom Navigation */}
        {showBottomNav && (
          <nav
            className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-pink-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95"
            aria-label="Primary Navigation"
          >
            <div className="flex h-16 items-center justify-around px-1">
              {bottomNav.map((item) => {
                const Icon = item.icon;
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateScreen(item.id)}
                    className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                      active ? 'text-[#7C3AED] dark:text-violet-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                    }`}
                  >
                    <div className="relative">
                      <Icon className={`h-5 w-5 ${active ? 'stroke-[2.5]' : 'stroke-2'}`} />
                      {Boolean(item.badge && item.badge > 0) && (
                        <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EC4899] px-1 text-[9px] font-bold text-white">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        {/* Hamburger Menu Drawer (NO Admin Panel link inside User App!) */}
        {menuOpen && (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]">
            <div className="flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl dark:bg-slate-900">
              <div className={`${SKP_HEADER_GRADIENT} p-5 text-white`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={currentUser.avatarUrl || b.appLogoUrl || SKP_ICON}
                      alt={currentUser.displayName}
                      className="h-10 w-10 rounded-xl object-cover shadow-xs"
                    />
                    <div>
                      <div className="font-display text-sm font-extrabold">{currentUser.displayName}</div>
                      <div className="text-[11px] text-pink-100">
                        @{currentUser.username} · {currentUser.gender}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full p-1 hover:bg-white/15 cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-3 inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold">
                  {currentUser.membership.toUpperCase()} MEMBER
                </div>
              </div>

              <div className="flex-1 space-y-1 p-3 text-sm">
                <button
                  type="button"
                  onClick={() => navigateScreen('notifications')}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-pink-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Bell className="h-4 w-4 text-[#7C3AED]" /> Notifications
                  </span>
                  {unreadNotifs > 0 && (
                    <span className="rounded-full bg-[#EC4899] px-2 py-0.5 text-[10px] font-bold text-white">
                      {unreadNotifs}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigateScreen('messages')}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-pink-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <MessageCircle className="h-4 w-4 text-[#7C3AED]" /> Messages
                  </span>
                  {unreadMsgCount > 0 && (
                    <span className="rounded-full bg-[#7C3AED] px-2 py-0.5 text-[10px] font-bold text-white">
                      {unreadMsgCount}
                    </span>
                  )}
                </button>

                {isFemale && (
                  <button
                    type="button"
                    onClick={() => navigateScreen('upload-reel')}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-pink-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Film className="h-4 w-4 text-[#EC4899]" /> Upload Reel
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleDarkMode}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-pink-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    {darkMode ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-[#4C1D95]" />}
                    {darkMode ? 'Light Mode' : 'Dark Mode'}
                  </span>
                  <span className="text-[10px] text-slate-400">{darkMode ? 'On' : 'Off'}</span>
                </button>

                <div className="pt-2">
                  <PWAInstallButton
                    label="Install SKP App"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-3 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 cursor-pointer"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 p-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                    toast('Signed out safely.');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-bold text-[#EF4444] hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            </div>
            <button
              type="button"
              className="flex-1 cursor-pointer"
              onClick={() => setMenuOpen(false)}
              aria-label="Close drawer backdrop"
            />
          </div>
        )}

        {activePopup && screen === 'home' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-display text-lg font-bold">{activePopup.title}</h3>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{activePopup.body}</p>
              <button
                type="button"
                onClick={() => setDismissedPopupId(activePopup.id)}
                className="mt-5 w-full rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
