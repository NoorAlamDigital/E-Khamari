# e-KHAMARI (স্মার্ট খামারি) — Web & App Documentation

**Client / Owner:** SFAS Agro Products  
**Platform:** Smart Livestock & Farm Management Ecosystem (Web, PWA, API, and planned Android/iOS Mobile App)  
**Repository:** https://github.com/NoorAlamDigital/E-Khamari

---

## 1. Overview (প্রজেক্ট পরিচিতি)

**e-KHAMARI** combines farm management tools, a scientific ration calculator, digital cattle identification (QR), marketplaces, tele-vet services, farm worker matching, and a central admin dashboard into one unified platform.

### The 6 Core Portals
| # | Portal | Route | Description |
|---|--------|-------|-------------|
| 1 | **Animal Feed & Group Buying** (পশুখাদ্য ও যৌথ ক্রয়) | `/dashboard/feeds` | Feed catalog, verified suppliers, group-buying calculator, booking persistence, and inventory restock alerts |
| 2 | **Smart Ration Calculator** (রেশন ক্যালকুলেটর) | `/dashboard/ration` | Calculates daily Dry Matter (DM), green fodder, dry straw, concentrate, water, mineral mixture, and estimated daily cost (BDT) |
| 3 | **Tele-Vet Services** (টেলি-ভেট সেবা) | `/dashboard/tele-vet` | Vet profiles, video/audio consultation appointment booking, and booking history |
| 4 | **Digital Cattle Marketplace** (ডিজিটাল গরুর হাট) | `/dashboard/marketplace` | Cattle listings with QR IDs, vaccination badges, search/filter, seller contact, and ad posting |
| 5 | **Amar Rakhal** (আমার রাখাল) | `/dashboard/rakhal` | Worker/rakhal profiles, skills, salary expectations, job postings, and application tracking |
| 6 | **Farm Equipment Marketplace** (খামারি ইকুইপমেন্টস) | `/dashboard/equipment` | Equipment catalog, warranty info, search/filter, inventory alerts, and order requests |

### Core Farm Management Features
- **Farm Dashboard (`/dashboard`)** — Summary KPIs, low-stock alert banner, daily farm task checklist, milk production trend chart, and farmer feedback panel.
- **Digital Cattle Profiles & QR (`/dashboard/cattle`)** — Cattle records, printable QR ID card modal, photo gallery, health/vaccination records, vaccination calendar, and SMS reminder logs.
- **Income & Expense Ledger (`/dashboard/ledger`)** — Track farm income/expenses, category breakdowns, and net balance.
- **Central Admin Dashboard (`/dashboard/admin`)** — Platform KPIs, 6-portal report chart with CSV export, notification center, and approval queue.
- **Authentication (`/login`)** — Firebase Email/Password + Google Sign-In (`farmer`, `vet`, `supplier`, `rakhal`, `buyer` roles).

---

## 2. Monorepo Structure

```text
E-Khamari/
├── apps/
│   ├── api/                         # Node.js + Express backend API (port 4000)
│   │   └── src/index.ts             # Hardened API server (/api/health, /api/ration/calculate)
│   ├── web/                         # Next.js 15 App Router website, web app & PWA (port 3000)
│   │   ├── public/                  # PWA icons & service worker (sw.js)
│   │   ├── next.config.ts           # Standalone output, security headers, source maps disabled
│   │   └── src/
│   │       ├── app/                 # App Router pages, layout, manifest, sitemap, robots, 404
│   │       ├── components/          # Reusable UI (charts, modals, PWA, inventory, feedback)
│   │       └── lib/                 # Firebase config, Auth context, Firestore service, utilities
│   └── mobile/                      # (Planned) React Native (Expo + TypeScript) Android & iOS app
├── packages/
│   └── shared/                      # Shared TypeScript types & Smart Ration Calculator logic
│       └── src/
│           ├── types.ts             # Domain interfaces (Cattle, Feed, Equipment, Vet, etc.)
│           └── ration.ts            # calculateDailyRation()
├── docs/
│   ├── ARCHITECTURE.md              # Initial architecture & roadmap
│   └── DOCUMENTATION.md             # Full web & app documentation (this file)
├── firebase.json                    # Firebase Hosting & Firestore config
├── firebase-applet-config.json      # Firebase Web client config
├── firestore.rules                  # Production-oriented Firestore Security Rules
└── firestore.indexes.json           # Composite Firestore indexes
```

---

## 3. Tech Stack

- **Web Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4 (with Dark Mode support)
- **Data Visualization & Export:** `recharts`, `qrcode.react`, `html-to-image`, `jspdf`, `lucide-react`
- **Backend API:** Node.js, Express, TypeScript, `cors`, `dotenv`
- **Cloud & Database:** Firebase Authentication (Email/Password & Google Sign-In), Cloud Firestore
- **Shared Core:** `@ekhamari/shared` workspace package
- **Mobile App (Planned):** React Native (Expo + TypeScript) using EAS Build for Android (`.apk`/`.aab`) and iOS (`.ipa`)

---

## 4. API Endpoints (`apps/api`)

Base URL (local): `http://localhost:4000`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service health check (`status`, `service`, `timestamp`) |
| `POST` | `/api/ration/calculate` | Calculates daily cattle feed ration. Required body: `{ weightKg, breed, purpose }`; optional: `ageMonths`, `dailyMilkLiters`, `isPregnant` |

---

## 5. Firebase & Firestore Data Model

All user data is managed through `apps/web/src/lib/firestore-service.ts`. When a user is **signed in**, reads/writes go directly to **Cloud Firestore**. When signed out or offline, the app seamlessly falls back to browser **`localStorage`** so demo exploration still works.

| Collection | Scope | Purpose |
|------------|-------|---------|
| `users/{uid}` | Owner-only | User profile & role (cannot self-assign `admin`) |
| `farms/{farmId}` | Owner-only | Farm profile metadata |
| `cattle/{cattleId}` | Owner-only | Cattle digital profiles & QR codes |
| `healthRecords/{recordId}` | Owner-only | Vaccination, deworming & treatment history |
| `rationLogs/{logId}` | Owner-only | Saved Smart Ration Calculator results |
| `ledger/{entryId}` | Owner-only | Farm income & expense entries |
| `smsLogs/{logId}` | Owner-only | Simulated SMS vaccination reminder logs |
| `milkLogs/{logId}` | Owner-only | Daily morning/evening milk yield logs |
| `inventoryItems/{itemId}` | Owner-only | Feed & equipment stock tracking / low-stock alerts |
| `farmTasks/{taskId}` | Owner-only | Daily farm task checklist items |
| `userFeedbacks/{feedbackId}` | Owner-only | Farmer reviews & feature requests |
| `groupBuyBookings/{bookingId}` | Owner-only | Animal Feed group-buying bookings |
| `equipmentOrders/{orderId}` | Owner-only | Farm equipment order requests |
| `cattleListings/{listingId}` | Authenticated read / Owner write | Digital Cattle Marketplace listings |
| `jobApplications/{appId}` | Owner-only | Amar Rakhal job applications |
| `vetAppointments/{appointmentId}` | Owner-only | Tele-Vet audio/video appointment bookings |
| `adminApprovals/{approvalId}` | Owner / Admin | Admin approval queue items |
| `adminNotifications/{notificationId}` | Owner-only | Admin & platform notification items |

---

## 6. PWA & SEO

### Progressive Web App (PWA)
- **Manifest:** `/manifest.webmanifest` (`apps/web/src/app/manifest.ts`)
- **Service Worker:** `/sw.js` (`apps/web/public/sw.js`) registered via `PwaRegister`
- **Icons:** `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`, `icon.svg`
- **Install UI:** `PwaInstallProvider` + `PwaInstallButton` (`Install Apps` button in header and landing CTA)
- **Note:** Native 1-click PWA install requires serving over **HTTPS** in production (or `localhost` during development).

### SEO
- **Metadata (`apps/web/src/app/layout.tsx`):** `metadataBase`, `title.template`, Bengali & English `keywords`, `canonical`, `OpenGraph`, `Twitter Card`, `robots`.
- **Sitemap:** `/sitemap.xml` (`apps/web/src/app/sitemap.ts`).
- **Robots:** `/robots.txt` (`apps/web/src/app/robots.ts`, disallows `/dashboard/admin`).
- **Structured Data:** JSON-LD `WebApplication` schema in `apps/web/src/app/page.tsx`.
- **UX Boundaries:** Custom Bengali `not-found.tsx`, `dashboard/loading.tsx`, and `dashboard/error.tsx`.

---

## 7. Security Hardening

- **Next.js (`apps/web/next.config.ts`):**
  - `productionBrowserSourceMaps: false` (prevents exposing original source code in browser DevTools).
  - `poweredByHeader: false` (hides framework header).
  - HTTP headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security` (HSTS), `Permissions-Policy`, and `Cross-Origin-Opener-Policy: same-origin-allow-popups` (keeps Google Sign-In working).
- **Express API (`apps/api/src/index.ts`):**
  - Disabled `x-powered-by`, strict CORS allowlist (`ALLOWED_ORIGINS`), `100kb` JSON body limit, `100 req/min/IP` rate limiting, strict input validation on `/api/ration/calculate`, and safe error handling (no stack traces leaked).
- **Firestore (`firestore.rules`):**
  - Default-deny fallback (`allow read, write: if false`).
  - Owner-scoped access, immutable `ownerId`/`createdAt`, strict field whitelists, and type/range/enum checks on both `create` and `update`.
- **Secrets Hygiene:**
  - `.env` and `.env.local` are ignored via `.gitignore`.
  - Firebase Web client config keys (`apiKey`, `projectId`, `appId`) are intentionally public browser identifiers — database protection relies on deployed `firestore.rules`.

---

## 8. Mobile App Roadmap (`apps/mobile` — Planned)

When starting mobile development:
1. Initialize **React Native (Expo + TypeScript)** inside `apps/mobile`.
2. Reuse `@ekhamari/shared` (`types.ts` and `calculateDailyRation`).
3. Connect to the same Firebase project (`Auth` + `Firestore` offline persistence).
4. Use **Expo EAS Build** to compile Android (`.apk`/`.aab`) and iOS (`.ipa`) from Windows.
5. Note: Google Play Console ($25 one-time) and Apple Developer Account ($99/year) are required for store publishing.

---

## 9. Local Development & Commands

```bash
# Install dependencies (from repo root)
npm install

# Run Next.js web app (http://localhost:3000)
npm run dev:web

# Run Express API server (http://localhost:4000)
npm run dev:api

# Typecheck & build
npm run build --workspace=apps/api
npm run typecheck --workspace=apps/web
npm run build --workspace=apps/web

# Sync with GitHub (especially when collaborating with Google AI Studio)
git pull --rebase origin main
```

### Deployment Notes
- **Vercel (Recommended for `apps/web`):** Import the GitHub repository, set **Root Directory** to `apps/web`, and deploy.
- **Firebase Rules:** Deploy security rules using `firebase deploy --only firestore:rules` (or publish `firestore.rules` from Firebase Console).
- **Firebase Hosting:** Currently `next.config.ts` uses `output: 'standalone'`. If deploying via classic static Firebase Hosting instead of Vercel/Firebase App Hosting, update `next.config.ts` and `firebase.json` accordingly.
- **Google Sign-In:** Ensure your live domain and `localhost` are added under Firebase Console → **Authentication → Settings → Authorized domains**.
