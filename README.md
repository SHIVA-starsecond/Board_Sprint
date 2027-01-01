# BoardSprint CBSE 🎓

Unified, mobile-first, gamified **CBSE Class 10 & Class 12 Board Exam MCQ revision PWA** backed by **Supabase Auth + Supabase Postgres (with Row-Level Security)** and **5,044 lazy-loaded English PYQs**.

## Strict Auth & Routing Flow
1. **`/login` & `/register`** — Unauthenticated users are always redirected here. Includes **Email/Password**, **Forgot Password**, show/hide password toggle, and **Continue with Google**.
2. **`/select-class`** — New users (or logged-in users with no `active_class`) pick **Class 10 (CBSE)** or **Class 12 (CBSE)**.
3. **`/` (Main Dashboard)** — Returning users go straight to their saved class dashboard, with an instant Class 10/12 switcher pill and **Log Out** in **Shop & Profile**.

## One-Time Supabase Setup (3 Steps)
1. Create a free project at https://supabase.com
2. Open **SQL Editor → New Query**, paste the full contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run** (creates all 8 user-isolated tables, RLS policies, and automatic profile-creation trigger).
3. In **Vercel → Project Settings → Environment Variables** (and local `.env`), add:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
   *(Optional: enable Google OAuth under **Supabase → Authentication → Providers → Google**, and set Site URL to `https://boardsprint-10-hazel.vercel.app` with Redirect URL `https://boardsprint-10-hazel.vercel.app/**`.)*

## Local Dev
```bash
npm install
npm run dev
npm run build
```
