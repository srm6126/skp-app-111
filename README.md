# SKP – Connect • Share • Grow

SKP is a mobile-friendly social, reels, messaging, boutique shopping, and free-points gaming Progressive Web App (PWA) with separate **Female** and **Male** user experiences and a protected 35-section **Admin Panel** (`/admin612600`).

> **Framework note:** This project is built with **React + Vite** (not Next.js). It is preserved as React + Vite so none of your working features, designs, assets, or PWA setup are lost or rewritten. Vercel natively detects Vite and deploys it using the included `vercel.json`.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite 8, Lucide Icons, Recharts
- **Backend / API Server:** Express (`server.ts`) with bcrypt admin auth & AES-256-GCM API vault
- **Database & Auth:** Firebase Authentication (Email/Password + Google) & Cloud Firestore
- **Media Hosting:** Cloudinary (free tier — **no Firebase Storage used**)
- **PWA:** `vite-plugin-pwa` (Manifest, Service Worker, installable standalone app)

---

## 1. Install Dependencies

Requires **Node.js 20+**.

```bash
npm install
```

---

## 2. Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

All configurable variables (see `.env.example`):

| Group | Variables |
|---|---|
| Firebase Client | `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_DATABASE_ID` (and optional `VITE_FIREBASE_*` overrides) |
| App & Server | `APP_URL`, `PORT` |
| Admin Security | `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `CONFIG_ENCRYPTION_KEY`, `SESSION_SECRET` |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Agora Live/Calls | `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE` |
| SMTP Email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Push (FCM) | `FCM_SERVER_KEY` |
| Google OAuth | `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` |

---

## 3. Run Locally

Development server (runs Express + Vite on `http://localhost:3000`):

```bash
npm run dev
```

Type check:

```bash
npm run lint
```

Production build (outputs `dist/` and `server.js`):

```bash
npm run build
```

Run production build locally:

```bash
npm start
```

---

## 4. Deploy on Vercel (Step by Step)

1. Extract the ZIP archive (or push this folder to a GitHub repository).
2. Open [vercel.com/new](https://vercel.com/new) and import the project.
3. Vercel automatically detects **Vite** via `vercel.json`:
   - **Framework Preset:** `Vite`
   - **Build Command:** `vite build`
   - **Output Directory:** `dist`
4. Open **Settings → Environment Variables** and add your `NEXT_PUBLIC_FIREBASE_*` (or `VITE_FIREBASE_*`) values if you want to point to a custom Firebase project.
5. Click **Deploy**.
6. After deploy, add your `*.vercel.app` domain to **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works.

### Future Updates on Vercel (Zero Data Loss)

Because all user accounts, orders, KYC submissions, withdrawals, reports, and settings live in **Firebase Firestore** (not inside the code bundle), pushing a new update / ZIP to Vercel **re-deploys only the app code** and leaves all existing Firestore data intact.

### Note on Server-Side Admin APIs (`/api/*`)

The static Vite SPA on Vercel serves all User App screens, Firebase Auth, Firestore sync, and PWA install directly. The protected Admin API routes in `server.ts` (`/api/admin/*` bcrypt sessions, AES-256-GCM vault, `/api/content/scan`) require a persistent Node.js server (such as Render, Railway, or Fly.io) running `npm run build && npm start` with `ADMIN_PASSWORD`, `CONFIG_ENCRYPTION_KEY`, and `SESSION_SECRET` set.

---

## 5. Admin Login Setup

- **Admin Login:** `/admin612600/login` (bare `/admin612600` redirects to `/admin612600/login` or `/admin612600/dashboard`)
- **Admin Routes:** `/admin612600/dashboard`, `/admin612600/users`, `/admin612600/kyc`, `/admin612600/deposits`, `/admin612600/withdrawals`, `/admin612600/gaming`, `/admin612600/shopping`, `/admin612600/settings`, `/admin612600/api-config`, `/admin612600/audit-logs` (regular users receive `403 — Access Forbidden`)
- **User Routes:** `/`, `/login`, `/signup`, `/profile`, `/chat`, `/wallet`, `/reels`, `/gaming`, `/shopping`, `/notifications`, `/kyc`, `/settings`
- **Default Admin Username:** `01614526928`
- **Admin Password:** For security, do **not** store plaintext passwords in source code or README. Set `ADMIN_PASSWORD` in your server's environment secrets (or claim it securely during first-run setup, where it is hashed with `bcrypt`).

---

## 6. Service Setup Guides

### Firebase Setup
1. Create a free Spark-plan project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication → Email/Password** and **Google**.
3. Create a **Cloud Firestore** database and deploy `firestore.rules`.
4. Copy your Web App credentials into `.env` (or Vercel Environment Variables).

### Cloudinary Setup (Free Media Hosting — No Firebase Storage)
1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. Copy **Cloud Name**, **API Key**, and **API Secret** from the Cloudinary Dashboard.
3. Add them to your server `.env` and Admin Panel **Section 35**.

### Agora Setup (Live Video & Calls)
1. Create a free account at [console.agora.io](https://console.agora.io).
2. Create a project and copy the **App ID** and **App Certificate**.
3. Add them to your server `.env` and Admin Panel **Section 35**.

---

## 7. Future-Safe Data Architecture

To prevent future code updates from ever overwriting or destroying user data:

- **`src/lib/migrations.ts`** tracks `schemaVersion` in `adminSettings/schema` (`isPublic: true`) and defines a stable `COLLECTIONS` registry.
- On app load, `checkAndRunMigrations()` checks `schemaVersion` and runs **only pending additive migrations** (writes happen only for verified Admin sessions).
- All Firestore `setDoc` writes use **`{ merge: true }`** so existing fields are preserved.
- Code never runs `deleteCollection` or `clearAll`, never drops Firestore indexes, and never overwrites user data with empty objects.
- When releasing future schema changes:
  1. Keep old fields optional with safe defaults.
  2. Append a new idempotent step to `MIGRATIONS` in `src/lib/migrations.ts`.
  3. Increment `CURRENT_SCHEMA_VERSION`.
  4. Never edit or delete previously released migration steps.

---

## 8. Offline Fallback & Native PWA Install

- **Silent Local Fallback:** If Firebase environment variables are not configured, the app silently uses `localStorage` so it loads without crashing. Admin Panel → API Configuration honestly reports `Not Configured` for unconfigured external providers (Cloudinary, Agora, SMTP, FCM, Google OAuth). Adding real env vars in Vercel automatically enables live services.
- **Native PWA Install:** Configured via `public/manifest.json`, `public/sw.js`, startup `beforeinstallprompt` capture into `window.deferredPrompt` (`src/main.tsx`), first-visit `PWAInstallBanner` (auto-dismisses after 2–5s with Close `X`), and `PWAInstallButton` (including on the login page) with iOS Safari (`Tap Share → Add to Home Screen`) and Chrome (HTTPS) fallbacks.
