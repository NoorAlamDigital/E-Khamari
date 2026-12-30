# e-KHAMARI (স্মার্ট খামারি) — Architecture & Part-by-Part Roadmap

## 1. Tech Stack
- **Website, Web App & Admin Dashboard (`apps/web`)**: Next.js (React.js + TypeScript)
- **Mobile App (`apps/mobile`)**: React Native (Expo + TypeScript) — Android ও iOS-এর জন্য সিঙ্গেল কোডবেজ, অফলাইন সিংক সাপোর্টসহ
- **Backend (`apps/api`)**: Node.js + Express + TypeScript (Firebase Admin SDK ও থার্ড-পার্টি API ইন্টিগ্রেশন)
- **Cloud & Database**: Firebase (Authentication, Cloud Firestore, Cloud Storage, Cloud Messaging, Hosting)
- **Shared Core (`packages/shared`)**: টাইপ ডেফিনিশন, Smart Ration Calculator লজিক, ভ্যালিডেশন

---

## 2. Firestore Collections (Core Schema)
- `users/{uid}` — ব্যবহারকারীর প্রোফাইল ও রোল (`farmer`, `vet`, `supplier`, `rakhal`, `buyer`, `admin`)
- `farms/{farmId}` — খামারের তথ্য ও মালিকের `ownerId`
- `cattle/{cattleId}` — পশুর ডিজিটাল প্রোফাইল, `qrCodeId`, জাত, ওজন, দুধ উৎপাদন, স্বাস্থ্য অবস্থা
- `healthRecords/{recordId}` — টিকা, কৃমিনাশক, চিকিৎসা ও পরবর্তী তারিখ
- `rationLogs/{logId}` — Smart Ration Calculator-এর সংরক্ষিত হিসাব
- `ledger/{entryId}` — খামারের আয়-ব্যয়ের খাতা
- `feeds/{feedId}` & `groupBuys/{groupId}` — পশুখাদ্য ও যৌথ ক্রয় (Animal Feed & Group Buying)
- `cattleListings/{listingId}` — ডিজিটাল গরুর হাট
- `equipments/{itemId}` & `equipmentOrders/{orderId}` — খামারি ইকুইপমেন্টস মার্কেটপ্লেস
- `vetProfiles/{vetId}` & `appointments/{appointmentId}` — টেলি-ভেট সেবা
- `rakhalProfiles/{rakhalId}` & `jobs/{jobId}` — আমার রাখাল

---

## 3. Part-by-Part Development Plan
1. **Part 1 (বর্তমান ধাপ):** Monorepo সেটআপ, `packages/shared` (Core Types + Ration Calculator), ও আর্কিটেকচার ডকুমেন্টেশন।
2. **Part 2:** Next.js Web App (`apps/web`) ও Node.js Backend (`apps/api`) সেটআপ + Firebase Auth + খামার/পশুর প্রোফাইল, QR শনাক্তকরণ, স্বাস্থ্য রেকর্ড ও আয়-ব্যয়ের খাতা।
3. **Part 3:** React Native Expo মোবাইল অ্যাপ (`apps/mobile`) সেটআপ (Android & iOS) + অফলাইন সিংক + Smart Ration Calculator।
4. **Part 4:** Animal Feed & Group Buying + Farm Equipment Marketplace।
5. **Part 5:** Digital Cattle Marketplace (ডিজিটাল গরুর হাট)।
6. **Part 6:** Amar Rakhal (আমার রাখাল) + Tele-Vet Services (টেলি-ভেট সেবা)।
7. **Part 7:** Central Admin Dashboard, Push Notifications, Basic Reports ও ফাইনাল টেস্টিং।
