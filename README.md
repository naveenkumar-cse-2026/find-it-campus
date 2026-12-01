# Find It Campus

> **"One Campus. One Platform. Every Lost Item Found."**

A production-ready Smart Campus Lost & Found Management Platform built with **React, TypeScript, Vite, Tailwind CSS v4, Framer Motion, and Supabase** (PostgreSQL, Auth, Storage, Realtime, and Row Level Security).

---

## Key Features

### Student Panel (`/student`)
- Student registration & login with university metadata (`student_id`, `department`, `phone`)
- Report Lost Items (`FIC-LOST-XXXX`) & Found Items (`FIC-FOUND-XXXX`) with multi-photo upload
- Browse, search, and filter Lost & Found items by category, campus location, date range, and status
- **Smart Matching Engine (0–100 score)** with matching characteristic badges
- Submit ownership claim requests (`FIC-CLAIM-XXXX`) with identifying proof & supporting photos
- Real-time notifications & claim status tracking

### Admin Panel (`/admin`)
- KPI overview (Total Students, Lost Items, Found Items, Pending/Approved/Rejected Claims, Returned Items)
- Interactive analytics charts (Recharts) & **PDF / Excel report exports** (`jspdf`, `xlsx`)
- Review, approve, reject, or flag suspicious Lost & Found reports
- Side-by-side Claim Verification (claimant's `identifying_proof` vs confidential `hidden_identifying_details`)
- Manage student & staff accounts, categories, campus locations, broadcast notifications, and `activity_logs`

### Staff / Security Panel (`/staff`)
- Verify physical found items and update storage desk locations
- Review Admin-approved claims and verify student identity in person
- Record official item handovers (`handover_records`) and mark items as `Returned`
- Complete handover audit history

---

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, Lucide Icons, Recharts
- **Backend:** Supabase (PostgreSQL, Auth, Storage, Realtime, Row Level Security)
- **Exports:** `jspdf` + `jspdf-autotable` (PDF), `xlsx` (Excel)
- **Testing:** Vitest, Testing Library, `oxlint`
- **Deployment:** GitHub + Vercel (`vercel.json` SPA rewrites)

---

## Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run the migrations in order:
   1. `supabase/migrations/001_initial_schema.sql` — Tables, sequences (`FIC-LOST-XXXX`, `FIC-FOUND-XXXX`, `FIC-CLAIM-XXXX`), triggers, `public_found_items` view
   2. `supabase/migrations/002_rls_policies.sql` — Strict Row Level Security policies for `student`, `staff`, and `admin` roles
   3. `supabase/migrations/003_storage_and_realtime.sql` — `item-photos` bucket (5MB, image-only) and Realtime publication
   4. `supabase/migrations/004_seed_data.sql` — Initial campus categories and locations
3. Copy `.env.example` to `.env` and set your public client keys:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   > **Security:** Never place your Supabase `service_role` key in `.env` or any frontend code.
4. To promote a registered user to `admin` or `staff`, update their `role` in the Supabase SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@campus.edu';
   ```

---

## Local Development & Testing

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run unit & component tests
npm run test

# Type-check and build for production
npm run build

# Lint codebase
npm run lint
```

---

## Vercel Deployment

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables.
4. Deploy (`vercel.json` handles SPA client-side routing rewrites automatically).
