create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.lounges (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  created_by uuid not null default auth.uid()
    references auth.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.members (
  lounge_id uuid not null references public.lounges (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'staff' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  primary key (lounge_id, user_id)
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  lounge_id uuid not null references public.lounges (id) on delete restrict,
  name text not null check (length(btrim(name)) > 0),
  phone text,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  transaction_type text not null
    check (transaction_type in ('debt', 'payment')),
  amount_cents integer not null check (amount_cents > 0),
  note text not null default '',
  transaction_date date not null default current_date,
  created_by uuid not null default auth.uid()
    references auth.users (id) on delete restrict,
  voided boolean not null default false,
  created_at timestamptz not null default now()
);

create index members_user_id_idx on public.members (user_id);
create index students_lounge_id_idx on public.students (lounge_id);
create index transactions_student_date_idx
  on public.transactions (student_id, transaction_date desc);

-- These security-definer helpers avoid recursive membership RLS checks.
create function private.is_lounge_member(target_lounge_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.members as m
    where m.lounge_id = target_lounge_id
      and m.user_id = (select auth.uid())
  );
$function$;

create function private.is_lounge_owner(target_lounge_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.members as m
    where m.lounge_id = target_lounge_id
      and m.user_id = (select auth.uid())
      and m.role = 'owner'
  );
$function$;

create function private.is_lounge_creator(target_lounge_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.lounges as l
    where l.id = target_lounge_id
      and l.created_by = (select auth.uid())
  );
$function$;

revoke all on function private.is_lounge_member(uuid) from public, anon, authenticated;
revoke all on function private.is_lounge_owner(uuid) from public, anon, authenticated;
revoke all on function private.is_lounge_creator(uuid) from public, anon, authenticated;
grant execute on function private.is_lounge_member(uuid) to authenticated;
grant execute on function private.is_lounge_owner(uuid) to authenticated;
grant execute on function private.is_lounge_creator(uuid) to authenticated;

alter table public.lounges enable row level security;
alter table public.members enable row level security;
alter table public.students enable row level security;
alter table public.transactions enable row level security;

revoke all on table public.lounges, public.members, public.students, public.transactions
  from public, anon, authenticated;

grant select on table public.lounges to authenticated;
grant insert (name, created_by) on table public.lounges to authenticated;
grant update (name) on table public.lounges to authenticated;

grant select on table public.members to authenticated;
grant insert (lounge_id, user_id, role) on table public.members to authenticated;

grant select, delete on table public.students to authenticated;
grant insert (lounge_id, name, phone) on table public.students to authenticated;
grant update (name, phone) on table public.students to authenticated;

grant select on table public.transactions to authenticated;
grant insert (
  student_id,
  transaction_type,
  amount_cents,
  note,
  transaction_date,
  created_by
) on table public.transactions to authenticated;
grant update (voided) on table public.transactions to authenticated;

create policy lounges_read_for_members
  on public.lounges for select to authenticated
  using (private.is_lounge_member(id));

create policy lounges_create_for_self
  on public.lounges for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy lounges_rename_for_owners
  on public.lounges for update to authenticated
  using (private.is_lounge_owner(id))
  with check (
    private.is_lounge_owner(id)
    and created_by = (select auth.uid())
  );

create policy members_read_for_lounge
  on public.members for select to authenticated
  using (private.is_lounge_member(lounge_id));

create policy members_add_owner_or_staff
  on public.members for insert to authenticated
  with check (
    (
      role = 'owner'
      and user_id = (select auth.uid())
      and private.is_lounge_creator(lounge_id)
    )
    or (
      role = 'staff'
      and private.is_lounge_owner(lounge_id)
    )
  );

create policy students_read_for_lounge
  on public.students for select to authenticated
  using (private.is_lounge_member(lounge_id));

create policy students_add_for_lounge
  on public.students for insert to authenticated
  with check (private.is_lounge_member(lounge_id));

create policy students_edit_for_lounge
  on public.students for update to authenticated
  using (private.is_lounge_member(lounge_id))
  with check (private.is_lounge_member(lounge_id));

create policy students_remove_for_lounge
  on public.students for delete to authenticated
  using (private.is_lounge_member(lounge_id));

create policy transactions_read_for_student_lounge
  on public.transactions for select to authenticated
  using (
    exists (
      select 1
      from public.students as s
      where s.id = transactions.student_id
        and private.is_lounge_member(s.lounge_id)
    )
  );

create policy transactions_add_for_current_member
  on public.transactions for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1
      from public.students as s
      where s.id = transactions.student_id
        and private.is_lounge_member(s.lounge_id)
    )
  );

create policy transactions_void_for_student_lounge
  on public.transactions for update to authenticated
  using (
    exists (
      select 1
      from public.students as s
      where s.id = transactions.student_id
        and private.is_lounge_member(s.lounge_id)
    )
  )
  with check (
    exists (
      select 1
      from public.students as s
      where s.id = transactions.student_id
        and private.is_lounge_member(s.lounge_id)
    )
  );

create view public.student_balances
with (security_invoker = true)
as
select
  s.id as student_id,
  s.lounge_id,
  s.name,
  coalesce(
    sum(
      case
        when t.voided then 0::bigint
        when t.transaction_type = 'debt' then t.amount_cents::bigint
        when t.transaction_type = 'payment' then -(t.amount_cents::bigint)
      end
    ),
    0::bigint
  ) as balance_cents
from public.students as s
left join public.transactions as t on t.student_id = s.id
group by s.id, s.lounge_id, s.name;

grant select on table public.student_balances to authenticated;
