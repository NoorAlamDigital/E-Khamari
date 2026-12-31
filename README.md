# e-KHAMARI (স্মার্ট খামারি)

**e-KHAMARI** is a smart livestock and farm management platform built for **SFAS Agro Products**. It brings together farm management tools, a scientific ration calculator, digital cattle identification (QR), marketplaces, tele-vet services, and farm labor matching into one unified ecosystem.

## Core Platform & 6 Portals

1. **Animal Feed & Group Buying (পশুখাদ্য ও যৌথ ক্রয়)** — Browse cattle feed listings, verified suppliers, and join collective group-buying campaigns for wholesale discounts.
2. **Smart Ration Calculator (রেশন ক্যালকুলেটর)** — Calculate daily dry matter, green fodder, dry straw, concentrate, water, mineral mixture, and estimated daily cost (BDT) based on weight, breed, age, milk yield, and pregnancy status.
3. **Tele-Vet Services (টেলি-ভেট সেবা)** — Vet profiles, audio/video call appointment booking, and consultation history.
4. **Digital Cattle Marketplace (ডিজিটাল গরুর হাট)** — Cattle digital QR IDs, vaccination badges, search/filter, and listing creation.
5. **Amar Rakhal (আমার রাখাল)** — Worker/rakhal profiles, skills, job listings, and application matching.
6. **Farm Equipment Marketplace (খামারি ইকুইপমেন্টস)** — Search/filter farm machinery, warranty info, seller profiles, and order requests.

### Core Farm Features
- Digital Farm & Cattle Profiles with QR IDs
- Health & Vaccination Records
- Income & Expense Ledger (আয়-ব্যয়ের খাতা)
- Firebase Authentication & Firestore Offline Persistence
- Central Admin Dashboard, Basic Reports (CSV Export) & Notification Center

## Tech Stack

- **Web (`apps/web`):** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- **API (`apps/api`):** Node.js, Express, TypeScript
- **Shared Core (`packages/shared`):** Shared TypeScript types & Smart Ration Calculator logic
- **Cloud & Database:** Firebase (Authentication, Cloud Firestore, Hosting)
- **Mobile (Planned):** React Native (Expo + TypeScript) for Android & iOS

## Project Structure

```text
E-Khamari/
├── apps/
│   ├── api/                 # Node.js + Express backend API
│   └── web/                 # Next.js website & web app dashboard
├── packages/
│   └── shared/              # Shared types & Smart Ration Calculator
├── docs/
│   ├── ARCHITECTURE.md      # System schema & development roadmap
│   └── DOCUMENTATION.md     # Full web & app documentation
├── firebase.json
├── firestore.indexes.json
└── firestore.rules
```

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Firebase (Optional for local demo mode)
Copy `apps/web/.env.example` to `apps/web/.env.local` and fill in your Firebase Web App credentials:
```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```
> Without `.env.local`, the web app automatically falls back to browser `localStorage` so you can test cattle profiles, ledger entries, and ration logs immediately.

### 3. Run Locally
```bash
# Start Next.js website & web app (http://localhost:3000)
npm run dev:web

# Start Node.js API server (http://localhost:4000/api/health)
npm run dev:api
```

### 4. Build & Typecheck
```bash
npm run build --workspace=apps/api
npm run typecheck --workspace=apps/web
npm run build --workspace=apps/web
```

## License

Private project developed for **SFAS Agro Products**.
