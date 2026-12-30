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

## Staff accounts and lounge setup

1. In the Supabase dashboard, open **Authentication** settings and turn off public sign-ups (the setting may be called **Allow new users to sign up**).
2. Open **Authentication → Users** and use **Add user** to create the two staff accounts with their work email addresses and passwords. Confirm each account in the dashboard if Supabase asks.
3. In the **SQL Editor**, run the script below after replacing the two example email addresses and lounge name. It creates one lounge and links both existing Auth users to that same lounge: the first staff member is the owner and the second is staff. Run this setup script only once.

```sql
do $$
declare
  first_staff_id uuid;
  second_staff_id uuid;
  shared_lounge_id uuid;
begin
  select id into first_staff_id
  from auth.users
  where email = 'staff1@your-school.edu';

  select id into second_staff_id
  from auth.users
  where email = 'staff2@your-school.edu';

  if first_staff_id is null or second_staff_id is null then
    raise exception 'Create both staff users in Supabase Auth before running this script.';
  end if;

  insert into public.lounges (name, created_by)
  values ('Your Lounge Name', first_staff_id)
  returning id into shared_lounge_id;

  insert into public.members (lounge_id, user_id, role)
  values
    (shared_lounge_id, first_staff_id, 'owner'),
    (shared_lounge_id, second_staff_id, 'staff');

  raise notice 'Both staff members are linked to lounge %', shared_lounge_id;
end
$$;
```

The script uses the Supabase SQL Editor, which has database administrator access. The app now stores student names and optional phone numbers in `public.students`; the server gets `lounge_id` from the signed-in user's membership, and the existing row-level security policies restrict access to that lounge. Debt and payment transactions are not connected yet, so student balances display as `$0.00`.

## Sign in

Staff sign in at `/login` using the accounts you created. The app checks the Supabase session and the `members` table before showing protected pages, then reads the lounge name from `lounges`. Use **Sign out** in the top bar to end a session. `/signup` redirects to the sign-in page; new accounts must be created by an administrator in Supabase.

To test access, open the dashboard in a private/incognito window before signing in (it should redirect to `/login`), then sign in as each staff user. Both should see the same lounge name and student list. Add a student as one user, then reload as the other user to confirm the record is shared. Try editing the name and phone and searching by either value. A valid Auth user who is not in `members` should see a message asking the lounge owner to link the account.

The browser uses only the Supabase project URL and publishable key. These are public client settings; never put a service-role key or other secret in a `NEXT_PUBLIC_` variable. `.env.local` is ignored by Git. Keep any actual secret in server-only configuration and do not add it to `.env.example`.
