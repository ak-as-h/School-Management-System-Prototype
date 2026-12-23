# Supabase Setup Guide — Oakridge School Management System

Project ref: **`mntypfrjcyzapvnbvxmg`**  
Region: **`eu-west-1`**  
Project URL: **`https://mntypfrjcyzapvnbvxmg.supabase.co`**

## 1. Fill in `.env.local` (never commit)
Open `.env.local` in the project root and paste your keys from **Supabase Dashboard → Project Settings → API Keys**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://mntypfrjcyzapvnbvxmg.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
DATABASE_URL=postgresql://postgres.mntypfrjcyzapvnbvxmg:[YOUR-PASSWORD]@aws-0-eu-west-1.pooler.supabase.com:5432/postgres
```

> If your database password contains special characters (`@`, `#`, `$`, `%`, `&`, etc.), percent-encode them in `DATABASE_URL`.  
> Never prefix `SUPABASE_SECRET_KEY` or `DATABASE_URL` with `NEXT_PUBLIC_`.

## 2. Apply Schema, RLS Policies & Private Storage
Run both SQL files **in order** using either:

- **Option A — Supabase Dashboard SQL Editor (easiest):**
  1. Copy & run [20261223000001_initial_schema.sql](./supabase/migrations/20261223000001_initial_schema.sql)
  2. Copy & run [seed.sql](./supabase/seed.sql)

- **Option B — `psql` / terminal (requires `DATABASE_URL` with real password):**
  ```bash
  psql "$DATABASE_URL" -f supabase/migrations/20261223000001_initial_schema.sql
  psql "$DATABASE_URL" -f supabase/seed.sql
  ```

- **Option C — Supabase CLI:**
  ```bash
  supabase link --project-ref mntypfrjcyzapvnbvxmg
  supabase db push
  ```

## 3. Create Your First Principal Auth User
1. Go to **Supabase Dashboard → Authentication → Users → Add User** (e.g., `principal@oakridge.edu`).
2. Copy the created user's UUID and insert their profile row in SQL Editor:
   ```sql
   insert into public.profiles (
     id, employee_or_student_id, full_name, email, role, status, avatar_initials
   ) values (
     '<AUTH_USER_UUID>',
     'EMP-0001',
     'Dr. Kavita Menon',
     'principal@oakridge.edu',
     'principal',
     'active',
     'KM'
   );
   ```

## 4. Verify Connectivity
Start or restart the app (`npm run dev` or `npm run build && npm run start -p 3007`) and visit:
`http://localhost:3007/api/supabase/health`

It should return:
```json
{ "configured": true, "connected": true, "url": "https://mntypfrjcyzapvnbvxmg.supabase.co", ... }
```
(It never leaks secrets or database credentials.)

## Security Notes
- Every table in `public` has **RLS enabled**, uses `TO authenticated` (never deprecated `auth.role()`), and never trusts `user_metadata`.
- Privileged role/status escalation is blocked by `private.prevent_profile_privilege_escalation()`.
- `school-documents` storage bucket is **private** (`public = false`) with a 10 MB limit and PDF/JPEG/PNG/WEBP allowlist.
- Right now the UI still runs cleanly in local preview mode until keys are pasted and auth/context cutover is requested.
