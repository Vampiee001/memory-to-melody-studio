-- Referral credits backend (apply in Supabase when ready; app currently uses local demo ledger)
create table if not exists public.credit_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  referral_code text unique not null,
  balance integer not null default 10 check (balance >= 0),
  created_at timestamptz not null default now()
);
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references auth.users(id) on delete cascade,
  invitee_id uuid not null unique references auth.users(id) on delete cascade,
  code text not null,
  status text not null default 'joined' check (status in ('joined','qualified','rewarded','rejected')),
  qualified_at timestamptz, rewarded_at timestamptz,
  created_at timestamptz not null default now(),
  check (inviter_id <> invitee_id)
);
create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  delta integer not null, reason text not null, ref_id text,
  created_at timestamptz not null default now()
);
alter table public.credit_accounts enable row level security;
alter table public.referrals enable row level security;
alter table public.credit_ledger enable row level security;
-- Owner read only; all writes via security-definer RPCs / service role (anti-abuse caps server-side:
-- max 10 rewarded invites per inviter per month, +20 inviter on invitee first song, +10 invitee welcome)
create policy "own credit account" on public.credit_accounts for select using (auth.uid() = user_id);
create policy "own referrals" on public.referrals for select using (auth.uid() in (inviter_id, invitee_id));
create policy "own ledger" on public.credit_ledger for select using (auth.uid() = user_id);
