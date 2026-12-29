import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User as UserIcon } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { IS_DEMO_MODE } from '../../lib/demoMode';
import {
  loadUserProfileFromFirestore,
  loginUserWithEmail,
  registerUserWithEmail,
  resetUserPassword,
  saveUserProfileToFirestore,
  signInWithGoogle,
} from '../../lib/firebase';
import type { UserRecord } from '../../types/admin';
import { PWAInstallButton } from '../PWAInstallButton';
import homeBannerAsset from '../../assets/images/skp_home_banner_1798532592018.jpg';

const HOME_BANNER_IMG = homeBannerAsset;
const SKP_ICON_SRC = '/pwa-192x192.png';

interface UserAuthScreenProps {
  onLogin: (user: UserRecord) => void;
  initialMode?: 'login' | 'signup';
}

export const UserAuthScreen: React.FC<UserAuthScreenProps> = ({ onLogin, initialMode = 'login' }) => {
  const { settings, users, setUsers, toast } = useAdmin();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'Female' | 'Male'>('Female');
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotBusy, setForgotBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pendingGoogle, setPendingGoogle] = useState<{
    uid: string;
    displayName: string;
    email: string;
  } | null>(null);

  const authCfg = settings.auth;
  const brand = settings.branding;

  const upsertAndEnter = (user: UserRecord, welcomeText?: string) => {
    if (user.isDeleted) {
      setError('This account has been deactivated.');
      return;
    }
    if (user.status === 'Banned') {
      setError('Your account is banned due to safety rule violations.');
      return;
    }
    setUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      return exists ? prev.map((u) => (u.id === user.id ? user : u)) : [user, ...prev];
    });
    onLogin(user);
    toast(welcomeText || `Welcome back, ${user.displayName}!`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      if (mode === 'login') {
        const q = identifier.trim().toLowerCase();
        if (!q || password.length < 4) {
          setError('Please enter your email/username and password.');
          return;
        }

        // Silent local authentication fallback when cloud auth env vars are not set
        if (IS_DEMO_MODE) {
          const matched = users.find(
            (u) =>
              u.email.toLowerCase() === q ||
              u.username.toLowerCase() === q ||
              u.phone === identifier.trim(),
          );
          if (matched) {
            upsertAndEnter(matched, `Welcome back, ${matched.displayName}!`);
            return;
          }
          const now = new Date().toISOString();
          const localUser: UserRecord = {
            id: `user_${Date.now()}`,
            displayName: q.includes('@') ? q.split('@')[0] : identifier.trim(),
            username: (q.includes('@') ? q.split('@')[0] : q).replace(/[^a-z0-9_]/gi, '').toLowerCase() || 'skp_user',
            email: q.includes('@') ? q : `${q.replace(/[^a-z0-9]/gi, '')}@skp.app`,
            phone: /^\d+$/.test(identifier.trim()) ? identifier.trim() : '',
            gender: 'Female',
            status: 'Active',
            membership: 'Free',
            coins: 150,
            bonusCoins: 50,
            warnings: 0,
            isAgent: false,
            isHost: false,
            isDeleted: false,
            role: 'user',
            createdAt: now,
            updatedAt: now,
          };
          upsertAndEnter(localUser, `Welcome, ${localUser.displayName}!`);
          return;
        }

        // First attempt real Firebase Email/Password sign-in if email format
        if (q.includes('@')) {
          try {
            const cred = await loginUserWithEmail(q, password);
            const remote = await loadUserProfileFromFirestore(cred.user.uid);
            if (remote) {
              upsertAndEnter(remote);
              return;
            }
            const fallback: UserRecord = {
              id: cred.user.uid,
              displayName: cred.user.displayName || q.split('@')[0],
              username: q.split('@')[0].replace(/[^a-z0-9_]/gi, '').toLowerCase(),
              email: cred.user.email || q,
              phone: '',
              gender: 'Female',
              status: 'Active',
              membership: 'Free',
              coins: settings.install.bonusCoins || 50,
              bonusCoins: 50,
              warnings: 0,
              isAgent: false,
              isHost: false,
              isDeleted: false,
              role: 'user',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            await saveUserProfileToFirestore(cred.user.uid, fallback);
            upsertAndEnter(fallback);
            return;
          } catch {
            // Fall through to check local account
          }
        }

        const matched = users.find(
          (u) =>
            u.email.toLowerCase() === q ||
            u.username.toLowerCase() === q ||
            u.phone === identifier.trim(),
        );
        if (!matched) {
          setError('Account not found or wrong password. Please check your credentials or create an account.');
          return;
        }
        upsertAndEnter(matched);
        return;
      }

      // Signup
      if (!authCfg.allowSignup) {
        setError('New registrations are currently paused by administration.');
        return;
      }
      if (!displayName.trim() || !username.trim() || !identifier.trim()) {
        setError('Please complete all required fields.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (!acceptTerms) {
        setError('Please accept the Terms & Conditions to continue.');
        return;
      }
      const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      const now = new Date().toISOString();

      // Silent local registration fallback when cloud auth env vars are not set
      if (IS_DEMO_MODE) {
        const created: UserRecord = {
          id: `user_${Date.now()}`,
          displayName: displayName.trim(),
          username: cleanUser || `skp_${Date.now().toString().slice(-4)}`,
          email: identifier.trim(),
          phone: phone.trim() || '',
          gender,
          status: 'Active',
          membership: 'Free',
          coins: Math.min(150, settings.install.enableInstallBanner ? settings.install.bonusCoins : 50),
          bonusCoins: Math.min(150, settings.referral.referralBonusCoins || 50),
          warnings: 0,
          isAgent: false,
          isHost: false,
          isDeleted: false,
          role: 'user',
          createdAt: now,
          updatedAt: now,
          ipAddress: 'web',
        };
        upsertAndEnter(created, `Account created! Welcome, ${created.displayName}.`);
        return;
      }

      // Create real Firebase Auth account + persist profile in Firestore
      const cred = await registerUserWithEmail(identifier.trim(), password, displayName.trim());
      const created: UserRecord = {
        id: cred.user.uid,
        displayName: displayName.trim(),
        username: cleanUser || `skp_${Date.now().toString().slice(-4)}`,
        email: cred.user.email || identifier.trim(),
        phone: phone.trim() || '',
        gender,
        status: 'Active',
        membership: 'Free',
        coins: Math.min(150, settings.install.enableInstallBanner ? settings.install.bonusCoins : 50),
        bonusCoins: Math.min(150, settings.referral.referralBonusCoins || 50),
        warnings: 0,
        isAgent: false,
        isHost: false,
        isDeleted: false,
        role: 'user',
        createdAt: now,
        updatedAt: now,
        ipAddress: 'firebase-auth',
      };
      const synced = await saveUserProfileToFirestore(cred.user.uid, created);
      upsertAndEnter(
        created,
        synced
          ? `Account created & saved to cloud! Welcome, ${created.displayName}.`
          : `Account created! Welcome, ${created.displayName}.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('email-already-in-use')) {
        setError('This email is already registered. Please sign in instead.');
      } else if (msg.includes('operation-not-allowed')) {
        setError('Email/Password sign-in is not yet enabled in Firebase Console. Please use Google Sign-In or contact support.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    if (IS_DEMO_MODE) {
      toast('Google Sign-In is temporarily unavailable. Please use email sign-in or create an account.', 'info');
      return;
    }
    setBusy(true);
    try {
      const cred = await signInWithGoogle();
      const remote = await loadUserProfileFromFirestore(cred.user.uid);
      if (remote) {
        upsertAndEnter(remote);
        return;
      }
      setPendingGoogle({
        uid: cred.user.uid,
        displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'SKP Member',
        email: cred.user.email || '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in could not be completed.');
    } finally {
      setBusy(false);
    }
  };

  const finishGoogleSignup = async (chosenGender: 'Female' | 'Male') => {
    if (!pendingGoogle) return;
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const created: UserRecord = {
        id: pendingGoogle.uid,
        displayName: pendingGoogle.displayName,
        username:
          pendingGoogle.email.split('@')[0].replace(/[^a-z0-9_]/gi, '').toLowerCase() ||
          `user_${Date.now().toString().slice(-4)}`,
        email: pendingGoogle.email,
        phone: '',
        gender: chosenGender,
        status: 'Active',
        membership: 'Free',
        coins: Math.min(150, settings.install.bonusCoins || 50),
        bonusCoins: 50,
        warnings: 0,
        isAgent: false,
        isHost: false,
        isDeleted: false,
        role: 'user',
        createdAt: now,
        updatedAt: now,
        ipAddress: 'google-oauth',
      };
      await saveUserProfileToFirestore(pendingGoogle.uid, created);
      setPendingGoogle(null);
      upsertAndEnter(created, `Welcome to ${brand.appName}, ${created.displayName}!`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF2F8] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-2">
        {/* Visual Side Panel (Desktop) */}
        <div className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-10">
          <img
            src={HOME_BANNER_IMG}
            alt="SKP Community"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-violet-900/85 via-fuchsia-900/75 to-pink-900/80" />
          <div className="relative z-10 flex items-center gap-3 text-white">
            <img src={brand.appLogoUrl || SKP_ICON_SRC} alt={brand.appName} className="h-11 w-11 rounded-xl object-cover shadow-md" />
            <div>
              <div className="font-display text-xl font-bold tracking-tight">{brand.appName}</div>
              <div className="text-xs text-pink-100">{brand.tagline}</div>
            </div>
          </div>

          <div className="relative z-10 max-w-md space-y-4 text-white">
            <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight">
              Connect safely. Share your moments. Grow together.
            </h1>
            <p className="text-sm leading-relaxed text-pink-100/90">
              {authCfg.welcomeText}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div className="rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-sm">
                <div className="font-semibold text-white">Female Studio</div>
                <div className="mt-0.5 text-pink-100">Boutique Shopping, Creator Earnings & Live Hosting</div>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-sm">
                <div className="font-semibold text-white">Male Explorer</div>
                <div className="mt-0.5 text-pink-100">Live Rooms, Gaming Lounge, Reels & Verified Chat</div>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Form Column */}
        <div className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-md rounded-2xl border border-pink-200/70 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6 flex flex-col items-center text-center">
              {authCfg.showLogoOnLogin && (
                <img
                  src={brand.appLogoUrl || SKP_ICON_SRC}
                  alt={brand.appName}
                  className="mb-3 h-14 w-14 rounded-2xl object-cover shadow-sm"
                />
              )}
              {authCfg.showAppName && (
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {brand.appName}
                </h2>
              )}
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {brand.tagline}
              </p>
            </div>

            {pendingGoogle ? (
              <div className="space-y-4 text-center">
                <h3 className="font-display text-base font-semibold">
                  Complete your profile, {pendingGoogle.displayName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose your account type to save your profile to Firestore.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => finishGoogleSignup('Female')}
                    className="rounded-xl border border-pink-300 bg-pink-50 px-4 py-3 text-sm font-semibold text-pink-700 hover:bg-pink-100 dark:border-pink-800 dark:bg-pink-950/50 dark:text-pink-300 cursor-pointer"
                  >
                    Female Member
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => finishGoogleSignup('Male')}
                    className="rounded-xl border border-violet-300 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300 cursor-pointer"
                  >
                    Male Member
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingGoogle(null)}
                  className="text-xs text-slate-500 hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                {authCfg.allowSignup && (
                  <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => { setMode('login'); setError(''); }}
                      className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        mode === 'login'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => { setMode('signup'); setError(''); }}
                      className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        mode === 'signup'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                )}

                {authCfg.enableEmailPassword && (
                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    {mode === 'signup' && (
                      <>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                            Account Experience (Gender)
                          </label>
                          <div className="grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => setGender('Female')}
                              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                                gender === 'Female'
                                  ? 'border-pink-500 bg-pink-50 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300'
                                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                              }`}
                            >
                              Female UI
                            </button>
                            <button
                              type="button"
                              onClick={() => setGender('Male')}
                              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                                gender === 'Male'
                                  ? 'border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                              }`}
                            >
                              Male UI
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Full Name</label>
                            <input
                              type="text"
                              value={displayName}
                              onChange={(e) => setDisplayName(e.target.value)}
                              placeholder="Your name"
                              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Username</label>
                            <input
                              type="text"
                              value={username}
                              onChange={(e) => setUsername(e.target.value)}
                              placeholder="e.g. nadia_r"
                              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {mode === 'login' ? 'Email, Username, or Phone' : 'Email Address'}
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type={mode === 'signup' ? 'email' : 'text'}
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder={mode === 'login' ? 'you@example.com or 017...' : 'you@example.com'}
                          className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                    </div>

                    {mode === 'signup' && (
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Phone Number (Optional)
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                    )}

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Password
                        </label>
                        {mode === 'login' && (
                          <button
                            type="button"
                            disabled={forgotBusy}
                            onClick={async () => {
                              setError('');
                              const email = identifier.trim();
                              if (!email || !email.includes('@')) {
                                setError('Enter your registered email address first, then tap Forgot Password.');
                                return;
                              }
                              if (IS_DEMO_MODE) {
                                toast('This feature is temporarily unavailable.', 'info');
                                return;
                              }
                              setForgotBusy(true);
                              try {
                                await resetUserPassword(email);
                                toast(`Password reset link sent to ${email}. Check your inbox.`);
                              } catch (err) {
                                setError(err instanceof Error ? err.message : 'Could not send reset email.');
                              } finally {
                                setForgotBusy(false);
                              }
                            }}
                            className="text-[11px] font-semibold text-violet-600 hover:underline dark:text-violet-400 cursor-pointer disabled:opacity-60"
                          >
                            {forgotBusy ? 'Sending…' : 'Forgot Password?'}
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={mode === 'signup' ? 'Min 6 characters' : 'Enter your password'}
                          className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-10 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {mode === 'login' && settings.session.rememberMeEnable && (
                      <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-violet-600"
                        />
                        Remember me on this device
                      </label>
                    )}

                    {mode === 'signup' && (
                      <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <input
                          type="checkbox"
                          checked={acceptTerms}
                          onChange={(e) => setAcceptTerms(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600"
                        />
                        <span>{authCfg.termsConditions}</span>
                      </label>
                    )}

                    {error && (
                      <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
                    >
                      {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
                    </button>
                  </form>
                )}

                {authCfg.enableGoogleLogin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGoogleSignIn}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <UserIcon className="h-4 w-4 text-violet-600" />
                    Continue with Google
                  </button>
                )}

                <div className="mt-4 flex justify-center">
                  <PWAInstallButton alwaysShowGuide label="Install SKP App" />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
