/**
 * Future-safe Firestore Schema Registry & Migration Runner
 *
 * Golden rules enforced across SKP:
 * 1. NEVER delete Firestore collections or documents in migrations.
 * 2. NEVER overwrite existing user fields with empty values.
 * 3. ALWAYS use `{ merge: true }` on writes so existing fields stay intact.
 * 4. Keep collection names stable via `COLLECTIONS`.
 * 5. Track schema state under `adminSettings/schema` (`isPublic: true`) so
 *    both the app and admins can inspect the version while only verified
 *    admins can apply migrations.
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { IS_DEMO_MODE } from './demoMode';
import { db, isFirebaseAdminUser } from './firebase';

/** Bump this integer whenever you register a new migration step below. */
export const CURRENT_SCHEMA_VERSION = 1;

/** Stable Firestore collection names — do not rename without a migration. */
export const COLLECTIONS = {
  users: 'users',
  posts: 'posts',
  messages: 'messages',
  wallets: 'wallets',
  transactions: 'transactions',
  deposits: 'deposits',
  withdrawals: 'withdrawals',
  kycRequests: 'kycRequests',
  kycSubmissions: 'kycSubmissions',
  products: 'products',
  orders: 'orders',
  games: 'games',
  gameHistory: 'gameHistory',
  notifications: 'notifications',
  userReports: 'userReports',
  reports: 'reports',
  blockedUsers: 'blockedUsers',
  warnings: 'warnings',
  supportTickets: 'supportTickets',
  faqs: 'faqs',
  adminSettings: 'adminSettings',
  apiConfigurations: 'apiConfigurations',
  auditLogs: 'auditLogs',
  liveHistory: 'liveHistory',
  admins: 'admins',
} as const;

export const SCHEMA_DOC_ID = 'schema';

export interface MigrationStep {
  version: number;
  name: string;
  description: string;
  /** Must be strictly additive/idempotent and use `{ merge: true }`. */
  run: () => Promise<string>;
}

export interface MigrationResult {
  checked: boolean;
  fromVersion: number;
  toVersion: number;
  applied: Array<{ version: number; name: string; summary: string }>;
  skippedReason?: string;
}

/**
 * Append future migrations here in ascending version order.
 * Never edit or remove an already-released migration step.
 */
const MIGRATIONS: MigrationStep[] = [
  {
    version: 1,
    name: 'init_schema_version_tracking',
    description: 'Initialize schemaVersion tracking in adminSettings/schema without touching existing user records.',
    run: async () => 'Initialized schemaVersion=1 tracking document with merge semantics.',
  },
];

interface SchemaDocData {
  schemaVersion?: number;
  appliedMigrations?: Array<{ version: number; name: string; appliedAt: string; summary: string }>;
  lastMigratedAt?: string;
}

/** Read current schemaVersion from Firestore `adminSettings/schema`. */
export async function readSchemaVersion(): Promise<{
  version: number;
  appliedMigrations: Array<{ version: number; name: string; appliedAt: string; summary: string }>;
}> {
  if (IS_DEMO_MODE || !db) {
    return { version: CURRENT_SCHEMA_VERSION, appliedMigrations: [] };
  }
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.adminSettings, SCHEMA_DOC_ID));
    if (!snap.exists()) {
      return { version: 0, appliedMigrations: [] };
    }
    const raw = snap.data() as { data?: SchemaDocData } | undefined;
    const data = raw?.data || {};
    return {
      version: typeof data.schemaVersion === 'number' ? data.schemaVersion : 0,
      appliedMigrations: Array.isArray(data.appliedMigrations) ? data.appliedMigrations : [],
    };
  } catch {
    return { version: 0, appliedMigrations: [] };
  }
}

/**
 * Safely check `schemaVersion` and run pending migrations if needed.
 * - In Demo Mode: returns immediately with zero Firestore requests.
 * - On regular user sessions: read-only check (never attempts unauthorized writes).
 * - On verified Admin sessions: runs pending additive migrations and persists
 *   the new `schemaVersion` using `{ merge: true }`.
 */
export async function checkAndRunMigrations(updatedBy = 'admin'): Promise<MigrationResult> {
  if (IS_DEMO_MODE || !db) {
    return {
      checked: true,
      fromVersion: CURRENT_SCHEMA_VERSION,
      toVersion: CURRENT_SCHEMA_VERSION,
      applied: [],
      skippedReason: 'Local storage active.',
    };
  }
  const { version: currentVersion, appliedMigrations } = await readSchemaVersion();

  if (currentVersion >= CURRENT_SCHEMA_VERSION) {
    return {
      checked: true,
      fromVersion: currentVersion,
      toVersion: currentVersion,
      applied: [],
      skippedReason: 'Schema is already up to date.',
    };
  }

  if (!isFirebaseAdminUser()) {
    return {
      checked: true,
      fromVersion: currentVersion,
      toVersion: currentVersion,
      applied: [],
      skippedReason: 'Read-only session; pending migrations will run on next verified Admin login.',
    };
  }

  const pending = MIGRATIONS.filter((m) => m.version > currentVersion && m.version <= CURRENT_SCHEMA_VERSION)
    .sort((a, b) => a.version - b.version);

  const applied: Array<{ version: number; name: string; summary: string }> = [];
  const nextHistory = [...appliedMigrations];
  let latestVersion = currentVersion;

  for (const step of pending) {
    try {
      const summary = await step.run();
      const timestamp = new Date().toISOString();
      applied.push({ version: step.version, name: step.name, summary });
      nextHistory.push({ version: step.version, name: step.name, appliedAt: timestamp, summary });
      latestVersion = step.version;
      console.info(`[SKP Migration] Applied v${step.version} (${step.name}): ${summary}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[SKP Migration] Failed at v${step.version} (${step.name}):`, message);
      return {
        checked: true,
        fromVersion: currentVersion,
        toVersion: latestVersion,
        applied,
        skippedReason: `Stopped at v${step.version}: ${message}`,
      };
    }
  }

  const now = new Date().toISOString();
  try {
    // Matches firestore.rules isValidSetting(data) exactly, with merge: true
    await setDoc(
      doc(db, COLLECTIONS.adminSettings, SCHEMA_DOC_ID),
      {
        sectionId: SCHEMA_DOC_ID,
        isPublic: true,
        data: {
          schemaVersion: latestVersion,
          appliedMigrations: nextHistory.slice(-50),
          lastMigratedAt: now,
        },
        updatedBy: updatedBy.slice(0, 128),
        updatedAt: now,
      },
      { merge: true },
    );
  } catch (err) {
    console.warn('[SKP Migration] Could not persist schemaVersion:', err);
  }

  return {
    checked: true,
    fromVersion: currentVersion,
    toVersion: latestVersion,
    applied,
  };
}
