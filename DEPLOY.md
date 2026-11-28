# Deploying APEX-VERSE to Supabase + Vercel + Git

## 1. Supabase Setup
1. Create a free project at https://supabase.com
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. In **Authentication -> Providers -> Email**, disable "Confirm email" if you want instant username sign-up without email verification.
4. Copy your **Project URL** and **Anon Key** from **Settings -> API**.

## 2. Git Setup
```bash
git add .
git commit -m "APEX-VERSE initial release"
git remote add origin https://github.com/<your-username>/apex-verse.git
git push -u origin main
```

## 3. Vercel Deployment
1. Import the GitHub repo in https://vercel.com (Framework Preset: **Vite**).
2. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy! When these two env vars are present, APEX-VERSE automatically switches from the local Express/WS server to **Supabase Auth + Postgres + Supabase Realtime**.
