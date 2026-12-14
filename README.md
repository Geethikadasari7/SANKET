# SANKETRA — Beyond Prediction. Into Prevention.

**Live App:** [https://sanketra-two.vercel.app/](https://sanketra-two.vercel.app/)

SANKETRA is a privacy-first Student Wellbeing Early Intervention Companion built by **Team 91** for ServiceNow Co-Innovation Day 2026 (Track 02 – Early Warning System). It helps universities notice personal engagement shifts early, support students through voluntary Silent Signal check-ins and direct support requests, and coordinate real-time mentor follow-ups and campus referrals without clinical labels or invasive monitoring.

## Architecture & Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide Icons
- **Backend:** Supabase (PostgreSQL, Row Level Security, Supabase Auth, Supabase Realtime)
- **Hosting:** Vercel (frontend) + Supabase (database, auth, realtime)

> **Security & Honesty Design Principles**
> - No `LocalStorage` database fallback or fake API responses.
> - No clinical mental-health risk scores or automated diagnoses.
> - Private personal journal notes (`private_journal_note`) are isolated at the PostgreSQL RLS layer.
> - Mentor privileges cannot be self-assigned and require Administrator approval before student data is visible.
> - Real-time in-app notifications work out of the box via Supabase Realtime; external SMS OTP requires configuring a supported SMS provider in Supabase Auth.

---

## 1. Local Setup & Supabase Configuration

### Step A: Install dependencies
```bash
cd sanketra-app
npm install
```

### Step B: Create your Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. Open **Project Settings → Data API / API Keys** and copy:
   - `Project URL` (`VITE_SUPABASE_URL`)
   - `anon public key` (`VITE_SUPABASE_ANON_KEY`)
3. Copy `.env.example` to `.env.local` inside `sanketra-app/`:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```
*(Never place `service_role` keys in `.env.local` or frontend source code.)*

### Step C: Run SQL Migrations
In the Supabase Dashboard **SQL Editor**, run the three migration files in exact numerical order:
1. `supabase/migrations/001_initial_schema.sql` — Creates all 17 PostgreSQL tables, indexes, triggers, and enables `supabase_realtime` publication.
2. `supabase/migrations/002_rls_and_triggers.sql` — Creates auth signup triggers, privilege-escalation guards, and strict Row Level Security policies.
3. `supabase/migrations/003_demo_seed_rpc.sql` — Adds `seed_synthetic_student_history(target_student_id)` RPC so a student account can opt into synthetic 6-week demo history.

### Step D: Configure Auth Redirect URLs
In Supabase **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:5173` (or your Vercel production URL)
- **Redirect URLs:** add both `http://localhost:5173/**` and your Vercel deployment URL `https://your-app.vercel.app/**`.

### Step E: Promote Your First Administrator
1. Register one account normally through the UI.
2. Open Supabase **SQL Editor** and run:
```sql
UPDATE public.profiles
SET role = 'admin', approval_status = 'approved'
WHERE email = 'your-admin-email@example.com';
```
3. Sign out and sign back in to open the **SANKETRA Administrator Console**, where you can approve mentors, assign students to mentors, and generate Team 91 demo invite codes.

### Step F: Run Locally
```bash
npm run dev
```

---

## 2. Vercel Deployment
1. Push `sanketra-app/` (or the `SANKETRA` repository root) to GitHub and import directly in Vercel.
2. Add environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy (`vite build` outputs `dist/`).

---

## 3. Live End-to-End Verification Checklist (Tests 1–8)
1. **Landing & Contact:** Verify animated campus photo slideshow (`LandingPage`), Team 91 cards (`About Us`), and Contact Us DB insertion into `contact_messages`.
2. **Student Registration & Verification:** Register a student account via `Student Login → Student Registration` and verify email if enabled.
3. **Mentor Registration & Approval Gate:** Register a mentor account; confirm they see `"Mentor Approval Pending"` until approved in the Admin Console.
4. **Student–Mentor Pairing:** In Admin Console, approve the mentor and assign the student account.
5. **Realtime Check-in → Mentor Alert:** Open Browser 1 (Student) and Browser 2 (Mentor). Submit a Silent Signal check-in with `"Yes, please."` in Browser 1; verify the alert and notification appear live in Browser 2 without refreshing.
6. **Mentor Referral & Follow-up → Student Sync:** In Browser 2 (Mentor), create a referral or update Follow-up status (`New` → `Reviewed` → `Contacted` → `Referred` → `Resolved`); verify Browser 1 (Student) updates in real time.
7. **Privacy Isolation:** Toggle off `Share check-in mood & summary` or enter text in `Private Personal Reflection`; verify mentors cannot read private notes.
8. **Password Recovery:** Trigger `Forgot Password` from Login, open the Supabase email link, and verify `/reset-password` updates the password cleanly.
