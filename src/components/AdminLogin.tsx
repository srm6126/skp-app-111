import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { apiRequest } from '../lib/adminStore';
import { IS_DEMO_MODE } from '../lib/demoMode';
import { signInWithGoogle } from '../lib/firebase';
import { btnPrimary, btnSecondary, Field, inputCls } from './AdminUI';

interface AuthStatus {
  needsSetup: boolean;
  configuredViaEnv: boolean;
  usernameHint: string;
  hasPersistentEncryptionKey: boolean;
}

export const AdminLogin: React.FC<{ onAuthenticated: () => void; onBackToApp: () => void }> = ({
  onAuthenticated,
  onBackToApp,
}) => {
  const { setAdminSession, queueAdminHashSync, toast, firebaseUser, settings } = useAdmin();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [username, setUsername] = useState('01614526928');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<AuthStatus>('/api/admin/auth/status')
      .then((res) => {
        setStatus(res);
        if (res.usernameHint) setUsername(res.usernameHint);
      })
      .catch(() => {
        setStatus({
          needsSetup: false,
          configuredViaEnv: false,
          usernameHint: '01614526928',
          hasPersistentEncryptionKey: false,
        });
        if (!IS_DEMO_MODE) {
          setError('Authentication service is temporarily unavailable.');
        }
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (status?.needsSetup) {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }
        const res = await apiRequest<{
          token: string;
          user: { username: string; role: string };
          passwordHash?: string;
        }>(
          '/api/admin/auth/setup',
          {
            method: 'POST',
            body: JSON.stringify({ username: username.trim(), password }),
          },
        );
        if (res.passwordHash) {
          void queueAdminHashSync(res.user.username, res.passwordHash);
        }
        setAdminSession(res.token, res.user);
        toast('Admin credentials claimed and hashed with bcrypt.');
        onAuthenticated();
      } else {
        const res = await apiRequest<{ token: string; user: { username: string; role: string } }>(
          '/api/admin/auth/login',
          {
            method: 'POST',
            body: JSON.stringify({ username: username.trim(), password }),
          },
        );
        setAdminSession(res.token, res.user);
        toast(`Signed in as ${res.user.username}`);
        onAuthenticated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSync = async () => {
    if (IS_DEMO_MODE) {
      toast('This feature is temporarily unavailable.', 'info');
      return;
    }
    try {
      await signInWithGoogle();
      toast('Google Admin connected for Firestore sync.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Google sign-in failed.', 'error');
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {settings.branding.appName} Admin Console
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {status?.needsSetup
                ? 'First-run setup · bcrypt-secured'
                : 'Protected route · /admin612600'}
            </p>
          </div>
        </div>

        {status?.needsSetup && (
          <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
            No <span className="font-mono">ADMIN_PASSWORD</span> environment secret is set yet. Set your admin password below to hash and lock this console immediately.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Field label="Admin Username">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              className={`${inputCls} font-mono`}
            />
          </Field>

          <Field label={status?.needsSetup ? 'Create Admin Password' : 'Admin Password'}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={status?.needsSetup ? 'new-password' : 'current-password'}
              placeholder="Enter password"
              required
              className={inputCls}
            />
          </Field>

          {status?.needsSetup && (
            <Field label="Confirm Password">
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Re-enter password"
                required
                className={inputCls}
              />
            </Field>
          )}

          {settings.session.rememberMeEnable && !status?.needsSetup && (
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-600"
              />
              Remember this session ({settings.session.tokenExpiryDays} days policy)
            </label>
          )}

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading || !status} className={`${btnPrimary} w-full py-2.5`}>
            <Lock className="h-4 w-4" />
            <span>
              {loading
                ? 'Verifying…'
                : status?.needsSetup
                ? 'Save Password & Enter Admin'
                : 'Sign In to Admin Panel'}
            </span>
          </button>
        </form>

        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex flex-col gap-2">
            <button type="button" onClick={handleGoogleSync} className={`${btnSecondary} w-full`}>
              {firebaseUser ? `Firestore Sync: ${firebaseUser.email}` : 'Connect Google Admin for Firestore Sync'}
            </button>
            <button
              type="button"
              onClick={onBackToApp}
              className="mt-1 text-center text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              Return to SKP user portal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
