/**
 * Demo Mode detection & safe localStorage helpers.
 *
 * Demo Mode turns ON automatically when:
 * - `VITE_DEMO_MODE=true` or `NEXT_PUBLIC_DEMO_MODE=true`, OR
 * - No Firebase API key env var (`VITE_FIREBASE_API_KEY` / `NEXT_PUBLIC_FIREBASE_API_KEY`)
 *   is configured (unless explicitly disabled with `VITE_DEMO_MODE=false`).
 *
 * This lets the full SKP app run and persist state in `localStorage` with zero
 * environment variables, zero external API calls, and zero crashes on Vercel.
 */

const env = import.meta.env as Record<string, string | undefined>;

const explicitFlag = env.VITE_DEMO_MODE ?? env.NEXT_PUBLIC_DEMO_MODE;
const hasFirebaseEnvKey = Boolean(
  (env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_API_KEY.trim()) ||
    (env.NEXT_PUBLIC_FIREBASE_API_KEY && env.NEXT_PUBLIC_FIREBASE_API_KEY.trim()),
);

export const IS_DEMO_MODE: boolean =
  explicitFlag === 'true' ? true : explicitFlag === 'false' ? false : !hasFirebaseEnvKey;

export const DEMO_KEYS = {
  settings: 'skp_demo_settings_v1',
  users: 'skp_demo_users_v1',
  orders: 'skp_demo_orders_v1',
  kyc: 'skp_demo_kyc_v1',
  withdrawals: 'skp_demo_withdrawals_v1',
  reports: 'skp_demo_reports_v1',
  products: 'skp_demo_products_v1',
  tickets: 'skp_demo_tickets_v1',
  notifications: 'skp_demo_notifications_v1',
  deposits: 'skp_demo_deposits_v1',
  darkMode: 'skp_demo_dark_v1',
  currentUserId: 'skp_demo_current_user_id_v1',
} as const;

export function loadDemoState<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveDemoState<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors in demo mode
  }
}

/** Crisp inline SVG placeholder image used when Cloudinary is Not Configured. */
export function createPlaceholderImage(label = 'SKP Placeholder'): string {
  const safe = label.replace(/[<>&"']/g, '').slice(0, 28);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7C3AED"/><stop offset="100%" stop-color="#EC4899"/></linearGradient></defs><rect width="600" height="400" fill="url(#g)"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="28" font-weight="700">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
