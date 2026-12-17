-- BayarHub groups. Paste this whole file into Supabase: SQL Editor -> New query -> Run.
-- Safe to run again: it only creates what is missing.
--
-- The app never talks to these tables directly. Every read and write goes through
-- BayarHub's server (Vercel functions) with the secret key, so Row Level Security
-- is switched on with no policies: the public (publishable) key cannot read or
-- change anything here.

create table if not exists public.groups (
  code        text primary key,                 -- the random code in the invite link
  name        text not null,
  currency    text not null,                    -- balances are shown in this currency
  admin_hash  text not null,                    -- sha256 of the leader's secret token
  members     jsonb not null default '{}'::jsonb,  -- { memberId: { name, at } }
  bills       jsonb not null default '{}'::jsonb,  -- { billId: bill }
  closed      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.payments (
  id          uuid primary key default gen_random_uuid(),
  group_code  text not null references public.groups (code) on delete cascade,
  from_id     text not null,                    -- member who paid
  to_id       text not null,                    -- member who was paid
  amount      bigint not null check (amount > 0), -- minor units of the group currency
  created_at  timestamptz not null default now()
);
create index if not exists payments_group_idx on public.payments (group_code);

-- Phones that asked for a notification when a group gets a new bill.
create table if not exists public.push_subs (
  group_code  text not null references public.groups (code) on delete cascade,
  endpoint    text not null,                    -- the phone's push address
  member_id   text,                             -- who they are in the group (not told about their own bills)
  sub         jsonb not null,                   -- the full push subscription
  created_at  timestamptz not null default now(),
  primary key (group_code, endpoint)
);

-- Added later: the leaderboard places we last told this phone about, so it only hears about climbs.
alter table public.push_subs add column if not exists ranks jsonb not null default '{}'::jsonb;

-- Added later: lets every member add the bills they paid, not only the leader.
alter table public.groups add column if not exists anyone_adds boolean not null default false;

alter table public.groups   enable row level security;
alter table public.payments enable row level security;
alter table public.push_subs enable row level security;

-- Add or replace one bill, and make sure everyone on it is a member.
-- Done in one statement so two quick saves can never undo each other.
-- Items other members tapped ("claims") are kept unless the bill's owner has already
-- seen them (claimsSeen), so a save from the owner's phone never wipes a friend's tap.
create or replace function public.group_put_bill(p_code text, p_bill jsonb)
returns void
language sql
as $$
  update public.groups g
     set bills = g.bills || jsonb_build_object(
           p_bill->>'id',
           (p_bill - 'claims') || jsonb_build_object('claims', coalesce((
             select jsonb_object_agg(i.key, i.kept)
               from (
                 select it.key,
                        (select jsonb_object_agg(m.key, m.value)
                           from jsonb_each(it.value) m
                          where coalesce((m.value->>'at')::bigint, 0) > coalesce((p_bill->>'claimsSeen')::bigint, 0)) as kept
                   from jsonb_each(coalesce(g.bills->(p_bill->>'id')->'claims', '{}'::jsonb)) it
               ) i
              where i.kept is not null
           ), '{}'::jsonb))
         ),
         members = g.members || coalesce((
           select jsonb_object_agg(
                    p->>'id',
                    jsonb_build_object(
                      'name', p->>'name',
                      'at', coalesce(g.members->(p->>'id')->'at', to_jsonb(now()))
                    ))
             from jsonb_array_elements(coalesce(p_bill->'people', '[]'::jsonb)) p
            where coalesce(p->>'id', '') <> ''
         ), '{}'::jsonb),
         updated_at = now()
   where g.code = p_code;
$$;

create or replace function public.group_remove_bill(p_code text, p_bill_id text)
returns void
language sql
as $$
  update public.groups
     set bills = bills - p_bill_id, updated_at = now()
   where code = p_code;
$$;

-- A member taps (or untaps) an item they had. Stored beside the bill's own "who had it",
-- so it survives the owner's next save.
create or replace function public.group_claim(p_code text, p_bill text, p_item text, p_member text, p_on boolean, p_at bigint)
returns boolean
language sql
as $$
  update public.groups g
     set bills = jsonb_set(
           g.bills,
           array[p_bill, 'claims'],
           coalesce(g.bills->p_bill->'claims', '{}'::jsonb) || jsonb_build_object(
             p_item,
             coalesce(g.bills->p_bill->'claims'->p_item, '{}'::jsonb)
               || jsonb_build_object(p_member, jsonb_build_object('on', p_on, 'at', p_at))
           )
         ),
         updated_at = now()
   where g.code = p_code and g.bills ? p_bill
  returning true;
$$;

-- Added later: the same tap with a count, for an item there was more than one of.
create or replace function public.group_claim(p_code text, p_bill text, p_item text, p_member text, p_on boolean, p_at bigint, p_n int)
returns boolean
language sql
as $$
  update public.groups g
     set bills = jsonb_set(
           g.bills,
           array[p_bill, 'claims'],
           coalesce(g.bills->p_bill->'claims', '{}'::jsonb) || jsonb_build_object(
             p_item,
             coalesce(g.bills->p_bill->'claims'->p_item, '{}'::jsonb)
               || jsonb_build_object(p_member, jsonb_build_object('on', p_on, 'at', p_at, 'n', p_n))
           )
         ),
         updated_at = now()
   where g.code = p_code and g.bills ? p_bill
  returning true;
$$;

-- A friend adds themselves from the invite page.
create or replace function public.group_join(p_code text, p_id text, p_name text)
returns void
language sql
as $$
  update public.groups g
     set members = g.members || jsonb_build_object(
           p_id,
           jsonb_build_object('name', p_name, 'at', coalesce(g.members->p_id->'at', to_jsonb(now())))
         ),
         updated_at = now()
   where g.code = p_code;
$$;

-- Only the server (secret key) may call these.
revoke all on function public.group_put_bill(text, jsonb)     from public, anon, authenticated;
revoke all on function public.group_remove_bill(text, text)   from public, anon, authenticated;
revoke all on function public.group_join(text, text, text)    from public, anon, authenticated;
revoke all on function public.group_claim(text, text, text, text, boolean, bigint) from public, anon, authenticated;
grant execute on function public.group_put_bill(text, jsonb)   to service_role;
grant execute on function public.group_remove_bill(text, text) to service_role;
grant execute on function public.group_join(text, text, text)  to service_role;
grant execute on function public.group_claim(text, text, text, text, boolean, bigint) to service_role;
revoke all on function public.group_claim(text, text, text, text, boolean, bigint, int) from public, anon, authenticated;
grant execute on function public.group_claim(text, text, text, text, boolean, bigint, int) to service_role;
