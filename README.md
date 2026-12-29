# Lounge Ledger

Lounge Ledger is a mobile-friendly app for lounge staff to keep track of student debts. This repository is set up with the Next.js App Router, Tailwind CSS, and the Supabase JavaScript client. The existing app uses TypeScript.

## Getting started

Install dependencies and run the development server:

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Supabase connection

The local Supabase settings are in `.env.local` (ignored by Git). For a new checkout, copy `.env.example` to `.env.local`, then fill in the project URL and publishable key from your Supabase project's API settings. Restart the development server after changing environment variables.

The browser client in `lib/supabase/client.ts` reads only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Those two values are public by design. Keep any secret or service-role key in a server-only environment variable without the `NEXT_PUBLIC_` prefix, and never commit real credentials.

## Database setup

Paste and run `supabase/migrations/20261230000000_create_lounge_ledger.sql` once in the Supabase SQL Editor. It creates the lounge, member, student, and transaction tables, their access policies, and a `student_balances` view that calculates balances from non-voided transactions.

The app's current screens still use fake data and do not call Supabase. Authentication and the initial lounge/member setup must be completed in Supabase before authenticated staff can use the database. Transaction rows are retained; staff can void a row but cannot delete it.
