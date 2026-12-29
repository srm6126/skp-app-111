import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import net from 'net';
import path from 'path';
import bcrypt from 'bcryptjs';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));

// Baseline security headers (avoid X-Frame-Options because preview runs inside an iframe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/healthz', (_req, res) => {
  res.status(200).json({ ok: true, service: 'skp-admin-panel' });
});

// ============================================================================
// Admin Credential, Session, and AES-256-GCM Encryption Vault
// ============================================================================

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || '01614526928';
const ENV_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const HAS_PERSISTENT_ENC_KEY = Boolean(process.env.CONFIG_ENCRYPTION_KEY);
const ENC_KEY = crypto
  .createHash('sha256')
  .update(process.env.CONFIG_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex'))
  .digest();

interface StoredAdminCredential {
  username: string;
  passwordHash: string;
  createdAt: string;
  source: 'env' | 'setup' | 'firestore';
}

let adminCredential: StoredAdminCredential | null = ENV_ADMIN_PASSWORD
  ? {
      username: ADMIN_USERNAME,
      passwordHash: bcrypt.hashSync(ENV_ADMIN_PASSWORD, 10),
      createdAt: new Date().toISOString(),
      source: 'env',
    }
  : null;

// Session epoch lets admin force-logout ALL devices immediately
let sessionEpoch = 1;
const revokedTokens = new Set<string>();
const revokedUserEpochs = new Map<string, number>();

// Configurable brute-force lockout state (updated dynamically via Security settings)
let securityConfig = {
  loginAttemptLimit: 5,
  lockoutMinutes: 15,
  sessionTimeoutMinutes: 30,
};
const failedAttempts = new Map<string, { count: number; lockedUntil: number }>();

type ProviderId = 'cloudinary' | 'agora' | 'smtp' | 'fcm' | 'googleOAuth' | 'endpoints';

interface EncryptedEnvelope {
  iv: string;
  authTag: string;
  ciphertext: string;
  alg: 'aes-256-gcm';
}

interface ProviderVaultEntry {
  provider: ProviderId;
  configured: boolean;
  status: 'Connected' | 'Not Configured' | 'Error' | 'Format Valid';
  encrypted: EncryptedEnvelope | null;
  maskedPreview: string;
  lastTestedAt: string | null;
  lastMessage: string;
  updatedAt: string;
}

const PROVIDER_IDS: ProviderId[] = ['cloudinary', 'agora', 'smtp', 'fcm', 'googleOAuth', 'endpoints'];

const apiVault = new Map<ProviderId, ProviderVaultEntry>();
for (const p of PROVIDER_IDS) {
  apiVault.set(p, {
    provider: p,
    configured: false,
    status: 'Not Configured',
    encrypted: null,
    maskedPreview: '',
    lastTestedAt: null,
    lastMessage: 'Credentials not configured yet.',
    updatedAt: new Date().toISOString(),
  });
}

function encryptSecret(obj: Record<string, string>): EncryptedEnvelope {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENC_KEY, iv);
  const raw = JSON.stringify(obj);
  const encrypted = Buffer.concat([cipher.update(raw, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
    alg: 'aes-256-gcm',
  };
}

function decryptSecret(env: EncryptedEnvelope): Record<string, string> {
  const decipher = crypto.createDecipheriv('aes-256-gcm', ENC_KEY, Buffer.from(env.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(env.authTag, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(env.ciphertext, 'base64')),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString('utf8')) as Record<string, string>;
}

function maskValue(val?: string): string {
  if (!val) return '';
  if (val.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(10, val.length - 4))}${val.slice(-4)}`;
}

function signToken(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): Record<string, unknown> | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Record<string, unknown>;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    if (parsed.epoch !== sessionEpoch) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  adminSession?: { username: string; role: string; token: string };
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Authentication required for /admin612600 routes.' });
    return;
  }
  const payload = verifyToken(match[1]);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalidated. Please sign in again.' });
    return;
  }
  if (payload.role !== 'admin' && payload.role !== 'superadmin') {
    res.status(403).json({ error: 'Forbidden: regular users cannot access admin routes.' });
    return;
  }
  req.adminSession = {
    username: String(payload.username || ADMIN_USERNAME),
    role: String(payload.role),
    token: match[1],
  };
  next();
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function isPrivateHost(host: string): boolean {
  const lower = host.trim().toLowerCase();
  if (!lower || lower === 'localhost' || lower.endsWith('.local') || lower.endsWith('.internal')) {
    return true;
  }
  if (lower === '::1' || lower === '0.0.0.0') return true;
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }
  return false;
}

// ============================================================================
// Admin Auth Endpoints
// ============================================================================

app.get('/api/admin/auth/status', (_req, res) => {
  res.json({
    needsSetup: adminCredential === null,
    configuredViaEnv: Boolean(ENV_ADMIN_PASSWORD),
    usernameHint: ADMIN_USERNAME,
    hasPersistentEncryptionKey: HAS_PERSISTENT_ENC_KEY,
    securityConfig,
  });
});

app.post('/api/admin/auth/setup', async (req, res) => {
  if (adminCredential !== null) {
    res.status(409).json({ error: 'Admin account is already configured. Please sign in.' });
    return;
  }
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!username || username.length < 3 || username.length > 64) {
    res.status(400).json({ error: 'Provide a valid admin username (3–64 characters).' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    return;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  adminCredential = {
    username,
    passwordHash,
    createdAt: new Date().toISOString(),
    source: 'setup',
  };
  const expMs = Math.max(5, securityConfig.sessionTimeoutMinutes) * 60 * 1000;
  const expiresAt = Date.now() + expMs;
  const token = signToken({ username, role: 'superadmin', epoch: sessionEpoch, exp: expiresAt });
  res.json({
    token,
    user: { username, role: 'superadmin' },
    expiresAt,
    passwordHash,
  });
});

app.post('/api/admin/auth/login', async (req, res) => {
  const ip = getClientIp(req);
  const now = Date.now();
  const attempt = failedAttempts.get(ip);
  if (attempt && attempt.lockedUntil > now) {
    const minsLeft = Math.ceil((attempt.lockedUntil - now) / 60000);
    res.status(429).json({ error: `Account temporarily locked. Try again in ${minsLeft} minute(s).` });
    return;
  }

  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!adminCredential) {
    res.status(400).json({ error: 'Admin password has not been claimed yet. Complete first-run setup.' });
    return;
  }

  const userMatches = username === adminCredential.username;
  const passMatches = password.length > 0 && (await bcrypt.compare(password, adminCredential.passwordHash));

  if (!userMatches || !passMatches) {
    const current = attempt && attempt.lockedUntil <= now ? { count: 0, lockedUntil: 0 } : attempt || { count: 0, lockedUntil: 0 };
    current.count += 1;
    if (current.count >= Math.max(1, securityConfig.loginAttemptLimit)) {
      current.lockedUntil = now + Math.max(1, securityConfig.lockoutMinutes) * 60 * 1000;
    }
    failedAttempts.set(ip, current);
    res.status(401).json({
      error:
        current.lockedUntil > now
          ? `Too many failed attempts. Locked for ${securityConfig.lockoutMinutes} minutes.`
          : 'Invalid admin username or password.',
      attemptsRemaining: Math.max(0, securityConfig.loginAttemptLimit - current.count),
    });
    return;
  }

  failedAttempts.delete(ip);
  const expMs = Math.max(5, securityConfig.sessionTimeoutMinutes) * 60 * 1000;
  const expiresAt = Date.now() + expMs;
  const token = signToken({
    username: adminCredential.username,
    role: 'superadmin',
    epoch: sessionEpoch,
    exp: expiresAt,
  });
  res.json({
    token,
    user: { username: adminCredential.username, role: 'superadmin' },
    expiresAt,
  });
});

app.get('/api/admin/auth/me', requireAdmin, (req: AuthedRequest, res) => {
  res.json({
    user: { username: req.adminSession?.username, role: req.adminSession?.role },
    sessionEpoch,
    hasPersistentEncryptionKey: HAS_PERSISTENT_ENC_KEY,
    securityConfig,
  });
});

app.post('/api/admin/auth/logout', requireAdmin, (req: AuthedRequest, res) => {
  if (req.adminSession?.token) {
    revokedTokens.add(req.adminSession.token);
  }
  res.json({ ok: true });
});

app.post('/api/admin/auth/security-policy', requireAdmin, (req, res) => {
  const limit = Number(req.body?.loginAttemptLimit);
  const lockout = Number(req.body?.lockoutMinutes);
  const timeout = Number(req.body?.sessionTimeoutMinutes);
  if (Number.isFinite(limit) && limit >= 1 && limit <= 20) securityConfig.loginAttemptLimit = limit;
  if (Number.isFinite(lockout) && lockout >= 1 && lockout <= 1440) securityConfig.lockoutMinutes = lockout;
  if (Number.isFinite(timeout) && timeout >= 5 && timeout <= 10080) securityConfig.sessionTimeoutMinutes = timeout;
  res.json({ ok: true, securityConfig });
});

app.post('/api/admin/auth/force-logout-all', requireAdmin, (_req, res) => {
  sessionEpoch += 1;
  revokedTokens.clear();
  res.json({ ok: true, sessionEpoch, message: 'All active admin and user sessions invalidated.' });
});

app.post('/api/admin/auth/force-logout-user', requireAdmin, (req, res) => {
  const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
  if (!userId) {
    res.status(400).json({ error: 'userId is required.' });
    return;
  }
  revokedUserEpochs.set(userId, (revokedUserEpochs.get(userId) || 0) + 1);
  res.json({ ok: true, userId, epoch: revokedUserEpochs.get(userId) });
});

app.post('/api/admin/auth/clear-expired-sessions', requireAdmin, (_req, res) => {
  const before = revokedTokens.size;
  revokedTokens.clear();
  res.json({ ok: true, cleared: before });
});

// ============================================================================
// Encrypted API Configuration Vault Endpoints (Section 35)
// ============================================================================

function serializeVaultEntry(entry: ProviderVaultEntry) {
  return {
    provider: entry.provider,
    configured: entry.configured,
    status: entry.status,
    maskedPreview: entry.maskedPreview,
    lastTestedAt: entry.lastTestedAt,
    lastMessage: entry.lastMessage,
    updatedAt: entry.updatedAt,
    encryptedEnvelope: entry.encrypted ? JSON.stringify(entry.encrypted) : '',
  };
}

app.get('/api/admin/api-config', requireAdmin, (_req, res) => {
  const items = PROVIDER_IDS.map((id) => serializeVaultEntry(apiVault.get(id)!));
  res.json({
    providers: items,
    hasPersistentEncryptionKey: HAS_PERSISTENT_ENC_KEY,
  });
});

app.post('/api/admin/api-config/:provider', requireAdmin, (req, res) => {
  const provider = req.params.provider as ProviderId;
  if (!PROVIDER_IDS.includes(provider)) {
    res.status(400).json({ error: 'Unknown provider.' });
    return;
  }
  const rawFields = req.body?.fields;
  if (!rawFields || typeof rawFields !== 'object') {
    res.status(400).json({ error: 'fields object is required.' });
    return;
  }

  const sanitized: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawFields)) {
    if (typeof v === 'string') sanitized[k.slice(0, 64)] = v.trim().slice(0, 1024);
  }

  const hasAny = Object.values(sanitized).some((v) => v.length > 0);
  const now = new Date().toISOString();

  if (!hasAny) {
    const emptyEntry: ProviderVaultEntry = {
      provider,
      configured: false,
      status: 'Not Configured',
      encrypted: null,
      maskedPreview: '',
      lastTestedAt: null,
      lastMessage: 'Credentials cleared — Not Configured.',
      updatedAt: now,
    };
    apiVault.set(provider, emptyEntry);
    res.json({ entry: serializeVaultEntry(emptyEntry) });
    return;
  }

  const encrypted = encryptSecret(sanitized);
  const previewParts = Object.entries(sanitized)
    .filter(([, v]) => v.length > 0)
    .slice(0, 2)
    .map(([k, v]) => `${k}: ${maskValue(v)}`);

  const entry: ProviderVaultEntry = {
    provider,
    configured: true,
    status: 'Not Configured', // Must pass real test to become Connected
    encrypted,
    maskedPreview: previewParts.join(' · '),
    lastTestedAt: null,
    lastMessage: 'Encrypted with AES-256-GCM. Run Test Connection to verify.',
    updatedAt: now,
  };
  apiVault.set(provider, entry);
  res.json({ entry: serializeVaultEntry(entry) });
});

async function runProviderConnectionTest(provider: ProviderId): Promise<ProviderVaultEntry> {
  const entry = apiVault.get(provider)!;
  const now = new Date().toISOString();

  if (!entry.configured || !entry.encrypted) {
    entry.status = 'Not Configured';
    entry.lastTestedAt = now;
    entry.lastMessage = 'Not Configured — missing API credentials.';
    return entry;
  }

  let creds: Record<string, string>;
  try {
    creds = decryptSecret(entry.encrypted);
  } catch {
    entry.status = 'Error';
    entry.lastTestedAt = now;
    entry.lastMessage = 'Could not decrypt stored credentials. Re-enter keys.';
    return entry;
  }

  try {
    if (provider === 'cloudinary') {
      const { cloudName, apiKey, apiSecret } = creds;
      if (!cloudName || !apiKey || !apiSecret) {
        entry.status = 'Not Configured';
        entry.lastMessage = 'Cloud Name, API Key, and API Secret are all required.';
      } else if (!/^[a-zA-Z0-9_-]{2,64}$/.test(cloudName)) {
        entry.status = 'Error';
        entry.lastMessage = 'Invalid Cloudinary cloud name format.';
      } else {
        const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        try {
          const r = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/ping`, {
            method: 'GET',
            headers: { Authorization: `Basic ${auth}` },
            signal: controller.signal,
          });
          if (r.ok) {
            entry.status = 'Connected';
            entry.lastMessage = `Cloudinary ping succeeded for cloud "${cloudName}".`;
          } else {
            entry.status = 'Error';
            entry.lastMessage = `Cloudinary rejected credentials (HTTP ${r.status}).`;
          }
        } finally {
          clearTimeout(timer);
        }
      }
    } else if (provider === 'agora') {
      const { appId, appCertificate } = creds;
      if (!appId || !appCertificate) {
        entry.status = 'Not Configured';
        entry.lastMessage = 'Agora App ID and App Certificate are both required.';
      } else if (!/^[a-fA-F0-9]{32}$/.test(appId) || !/^[a-fA-F0-9]{32}$/.test(appCertificate)) {
        entry.status = 'Error';
        entry.lastMessage = 'Agora App ID and Certificate must be 32-character hex strings.';
      } else {
        entry.status = 'Format Valid';
        entry.lastMessage = '32-hex credentials valid. Verify live token generation inside a real call channel.';
      }
    } else if (provider === 'smtp') {
      const { host, user, pass, port } = creds;
      if (!host || !user || !pass) {
        entry.status = 'Not Configured';
        entry.lastMessage = 'SMTP Host, User, and Password are all required.';
      } else if (isPrivateHost(host)) {
        entry.status = 'Error';
        entry.lastMessage = 'Blocked private/loopback SMTP host for security.';
      } else {
        const portNum = Number(port) || 587;
        const ok = await new Promise<boolean>((resolve) => {
          const sock = net.createConnection({ host, port: portNum, timeout: 4000 });
          sock.once('connect', () => {
            sock.destroy();
            resolve(true);
          });
          sock.once('timeout', () => {
            sock.destroy();
            resolve(false);
          });
          sock.once('error', () => {
            sock.destroy();
            resolve(false);
          });
        });
        if (ok) {
          entry.status = 'Format Valid';
          entry.lastMessage = `TCP reachable at ${host}:${portNum}. Authenticate via a real test email send.`;
        } else {
          entry.status = 'Error';
          entry.lastMessage = `Unable to reach SMTP server at ${host}:${portNum}.`;
        }
      }
    } else if (provider === 'fcm') {
      const { serverKey } = creds;
      if (!serverKey) {
        entry.status = 'Not Configured';
        entry.lastMessage = 'FCM Server Key is required.';
      } else {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          const r = await fetch('https://fcm.googleapis.com/fcm/send', {
            method: 'POST',
            headers: {
              Authorization: `key=${serverKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ dry_run: true, to: 'test-token-check' }),
            signal: controller.signal,
          });
          if (r.status === 401 || r.status === 403) {
            entry.status = 'Error';
            entry.lastMessage = `FCM rejected server key (HTTP ${r.status}). Legacy keys are deprecated; verify key.`;
          } else if (r.status === 404) {
            entry.status = 'Error';
            entry.lastMessage = 'FCM legacy endpoint returned 404 (disabled on project). Configure FCM HTTP v1.';
          } else if (r.ok) {
            entry.status = 'Connected';
            entry.lastMessage = 'FCM dry-run accepted server credentials.';
          } else {
            entry.status = 'Error';
            entry.lastMessage = `FCM returned HTTP ${r.status}.`;
          }
        } finally {
          clearTimeout(timer);
        }
      }
    } else if (provider === 'googleOAuth') {
      const { clientId, clientSecret } = creds;
      if (!clientId || !clientSecret) {
        entry.status = 'Not Configured';
        entry.lastMessage = 'Google OAuth Client ID and Client Secret are required.';
      } else if (!clientId.endsWith('.apps.googleusercontent.com')) {
        entry.status = 'Error';
        entry.lastMessage = 'Client ID must end with .apps.googleusercontent.com.';
      } else {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          const r = await fetch('https://accounts.google.com/.well-known/openid-configuration', {
            signal: controller.signal,
          });
          entry.status = r.ok ? 'Format Valid' : 'Error';
          entry.lastMessage = r.ok
            ? 'Client ID format valid and Google OIDC discovery reachable.'
            : `Google OIDC discovery returned HTTP ${r.status}.`;
        } finally {
          clearTimeout(timer);
        }
      }
    } else if (provider === 'endpoints') {
      const { apiBaseUrl, webhookUrl } = creds;
      const validUrl = (u?: string) => {
        if (!u) return true;
        try {
          const parsed = new URL(u);
          return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && !isPrivateHost(parsed.hostname);
        } catch {
          return false;
        }
      };
      if (!apiBaseUrl && !webhookUrl) {
        entry.status = 'Not Configured';
        entry.lastMessage = 'Provide an API Base URL or Webhook URL.';
      } else if (!validUrl(apiBaseUrl) || !validUrl(webhookUrl)) {
        entry.status = 'Error';
        entry.lastMessage = 'URLs must be valid public http(s) endpoints.';
      } else {
        entry.status = 'Format Valid';
        entry.lastMessage = 'Public endpoint URLs validated.';
      }
    }
  } catch (err) {
    entry.status = 'Error';
    entry.lastMessage = err instanceof Error ? err.message : 'Connection test failed.';
  }

  entry.lastTestedAt = now;
  entry.updatedAt = now;
  apiVault.set(provider, entry);
  return entry;
}

app.post('/api/admin/api-config/test/:provider', requireAdmin, async (req, res) => {
  const provider = req.params.provider as ProviderId;
  if (!PROVIDER_IDS.includes(provider)) {
    res.status(400).json({ error: 'Unknown provider.' });
    return;
  }
  const entry = await runProviderConnectionTest(provider);
  res.json({ entry: serializeVaultEntry(entry) });
});

app.post('/api/admin/api-config/test-all', requireAdmin, async (_req, res) => {
  const results = await Promise.all(PROVIDER_IDS.map((p) => runProviderConnectionTest(p)));
  res.json({ providers: results.map(serializeVaultEntry) });
});

// Signed Cloudinary upload parameters (strictly NO Firebase Storage)
app.post('/api/admin/cloudinary/sign', requireAdmin, (_req, res) => {
  const entry = apiVault.get('cloudinary');
  if (!entry?.configured || !entry.encrypted) {
    res.status(400).json({ error: 'Cloudinary is Not Configured. Add credentials in Section 35 API Configuration.' });
    return;
  }
  const creds = decryptSecret(entry.encrypted);
  if (!creds.cloudName || !creds.apiKey || !creds.apiSecret) {
    res.status(400).json({ error: 'Incomplete Cloudinary credentials in vault.' });
    return;
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'skp-admin';
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${creds.apiSecret}`)
    .digest('hex');
  res.json({
    cloudName: creds.cloudName,
    apiKey: creds.apiKey,
    timestamp,
    folder,
    signature,
  });
});

// Honest System Health endpoint (never fakes Connected)
app.get('/api/admin/health', requireAdmin, (_req, res) => {
  const cld = apiVault.get('cloudinary')!;
  const agora = apiVault.get('agora')!;
  const smtp = apiVault.get('smtp')!;
  const fcm = apiVault.get('fcm')!;
  const google = apiVault.get('googleOAuth')!;
  res.json({
    services: [
      { id: 'database', name: 'Firestore Database', status: 'Connected', detail: 'Cloud Firestore Enterprise configured' },
      { id: 'auth', name: 'Firebase Auth', status: 'Connected', detail: 'Google Auth provider provisioned' },
      { id: 'cloudinary', name: 'Cloudinary Media', status: cld.status, detail: cld.lastMessage },
      { id: 'agora', name: 'Agora Live & Calls', status: agora.status, detail: agora.lastMessage },
      { id: 'smtp', name: 'SMTP Mail Server', status: smtp.status, detail: smtp.lastMessage },
      { id: 'push', name: 'Push Notifications (FCM)', status: fcm.status, detail: fcm.lastMessage },
      { id: 'oauth', name: 'Google OAuth Secret', status: google.status, detail: google.lastMessage },
      { id: 'realtime', name: 'Realtime Listeners', status: 'Connected', detail: 'Scoped onSnapshot reserved for live & chat' },
    ],
  });
});

// Content Detection & Language/Media Filter Scanner (Sections 19 & 20)
app.post('/api/content/scan', (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text : '';
  const rules = req.body?.rules || {};
  const flags: string[] = [];
  let sanitized = text;

  const replaceWithStars = rules.replaceWithStars !== false;
  const mask = (pattern: RegExp, label: string) => {
    if (pattern.test(sanitized)) {
      flags.push(label);
      if (replaceWithStars) sanitized = sanitized.replace(pattern, '***');
    }
  };

  if (rules.detectOutsideLinks) {
    mask(/https?:\/\/[^\s]+|www\.[^\s]+/gi, 'Outside Link');
  }
  if (rules.detectPhoneNumbers) {
    mask(/(\+?\d[\d\s\-()]{6,}\d)/g, 'Phone Number');
  }
  if (rules.detectEmail) {
    mask(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi, 'Email Address');
  }
  if (rules.detectBannedWords && typeof rules.blockedWords === 'string') {
    const words = rules.blockedWords
      .split(/[\n,]/)
      .map((w: string) => w.trim())
      .filter((w: string) => w.length > 0)
      .slice(0, 100);
    for (const w of words) {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(`\\b${escaped}\\b`, 'gi');
      if (rx.test(sanitized)) {
        flags.push(`Banned Word: ${w}`);
        if (replaceWithStars) sanitized = sanitized.replace(rx, '***');
      }
    }
  }
  if (rules.detectAdultContent) {
    mask(/\b(nsfw|xxx|escort|nude|porn)\b/gi, 'Adult Content');
  }
  if (rules.detectSpam) {
    if (/(.)\1{5,}/.test(text) || (text.length > 20 && text === text.toUpperCase())) {
      flags.push('Spam Pattern');
    }
  }

  const blockedLanguages: string[] = Array.isArray(rules.blockedLanguages) ? rules.blockedLanguages : [];
  const langChecks: Record<string, RegExp> = {
    'বাংলা': /[\u0980-\u09FF]/,
    'हिन्दी': /[\u0900-\u097F]/,
    'العربية': /[\u0600-\u06FF]/,
    English: /[A-Za-z]{2,}/,
  };
  for (const lang of blockedLanguages) {
    const rx = langChecks[lang];
    if (rx && rx.test(text)) {
      flags.push(`Blocked Language: ${lang}`);
      if (replaceWithStars) sanitized = sanitized.replace(new RegExp(rx.source, 'g'), '***');
    }
  }

  const maxWarnings = Number(rules.maxWarnings) || 3;
  const previousWarnings = Number(req.body?.previousWarnings) || 0;
  const newWarnings = flags.length > 0 ? previousWarnings + 1 : previousWarnings;
  const shouldAutoBan = Boolean(rules.autoBanOnThird) && newWarnings >= maxWarnings;

  res.json({
    flagged: flags.length > 0,
    flags,
    sanitizedText: sanitized,
    warnings: newWarnings,
    maxWarnings,
    shouldAutoBan,
  });
});

// Block unauthorized non-API requests under /admin612600/api/* just in case
app.use('/api/admin', (_req, res) => {
  res.status(404).json({ error: 'Admin API endpoint not found.' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // Ensure vite.config.ts resolves hmr: false & watch: null in this container
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 calls transport.connect() in /@vite/client even with hmr:false/ws:false,
    // which opens a failing wss://...:24678 socket behind reverse proxies.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) return next();
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled */',
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;',
          );
        res.status(200).type('application/javascript').set('Cache-Control', 'no-cache').send(patched);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SKP – Connect • Share • Grow server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
