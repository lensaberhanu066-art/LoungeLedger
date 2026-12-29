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

1. Copy `.env.example` to `.env.local`.
2. In your Supabase project's API settings, copy the project URL and publishable key into `.env.local`.
3. Restart the development server after changing environment variables.

The URL and publishable key are intended for browser use. Never put a Supabase secret/service-role key in a `NEXT_PUBLIC_` variable or commit real credentials.

The Supabase client helper is in `lib/supabase/client.ts`. It creates the browser client only when called, so the app can start before Supabase credentials are configured. The existing screens are not connected to Supabase yet; there is no database schema or persistent authentication/ledger data setup.
