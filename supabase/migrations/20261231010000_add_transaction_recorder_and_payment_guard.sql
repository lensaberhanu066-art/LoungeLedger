alter table public.transactions
  add column created_by_email text;

update public.transactions as t
set created_by_email = u.email
from auth.users as u
where u.id = t.created_by;

create or replace function private.prepare_transaction_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_balance bigint;
begin
  if new.created_by is distinct from auth.uid() then
    raise exception 'Transaction creator must be the current user';
  end if;

  perform 1
  from public.students as s
  where s.id = new.student_id
    and private.is_lounge_member(s.lounge_id)
  for update;

  if not found then
    raise exception 'Student is not in the current member lounge';
  end if;

  select u.email
  into new.created_by_email
  from auth.users as u
  where u.id = new.created_by;

  if new.transaction_type = 'payment' then
    select coalesce(
      sum(
        case
          when t.transaction_type = 'debt' then t.amount_cents::bigint
          else -(t.amount_cents::bigint)
        end
      ),
      0::bigint
    )
    into current_balance
    from public.transactions as t
    where t.student_id = new.student_id
      and not t.voided;

    if new.amount_cents::bigint > current_balance then
      raise exception 'Payment cannot exceed the current student balance';
    end if;
  end if;

  return new;
end;
$function$;

revoke all on function private.prepare_transaction_insert()
  from public, anon, authenticated;

create trigger transactions_prepare_insert
  before insert on public.transactions
  for each row
  execute function private.prepare_transaction_insert();

create or replace function private.lock_transaction_student_balance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform 1
  from public.students as s
  where s.id = new.student_id
    and private.is_lounge_member(s.lounge_id)
  for update;

  if not found then
    raise exception 'Student is not in the current member lounge';
  end if;

  return new;
end;
$function$;

revoke all on function private.lock_transaction_student_balance()
  from public, anon, authenticated;

create trigger transactions_lock_balance_before_void
  before update of voided on public.transactions
  for each row
  execute function private.lock_transaction_student_balance();

drop policy transactions_void_for_student_lounge
  on public.transactions;

create policy transactions_void_for_student_lounge
  on public.transactions for update to authenticated
  using (
    not voided
    and exists (
      select 1
      from public.students as s
      where s.id = transactions.student_id
        and private.is_lounge_member(s.lounge_id)
    )
  )
  with check (
    voided
    and exists (
      select 1
      from public.students as s
      where s.id = transactions.student_id
        and private.is_lounge_member(s.lounge_id)
    )
  );
