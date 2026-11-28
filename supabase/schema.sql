-- Run in Supabase SQL Editor. Writes are restricted to the verified server route.
create table if not exists public.verifiable_proofs (
 id uuid primary key default gen_random_uuid(),
 wallet text not null,
 tx_signature text not null unique,
 challenge_type smallint not null check (challenge_type between 1 and 5),
 amount_sol numeric(20,9) not null check (amount_sol > 0),
 yield_earned_sol numeric(20,9) not null check (yield_earned_sol >= 0),
 telemetry_hash text not null check (telemetry_hash ~ '^[0-9a-f]{64}$'),
 passed boolean not null,
 created_at timestamptz not null default now()
);
create table if not exists public.yield_leaderboard (
 wallet text primary key,
 completed_vaults bigint not null default 0,
 total_yield_sol numeric(20,9) not null default 0
);
create or replace function public.update_yield_leaderboard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
 if new.passed then
 insert into public.yield_leaderboard(wallet, completed_vaults, total_yield_sol)
 values(new.wallet, 1, new.yield_earned_sol)
 on conflict(wallet) do update set
 completed_vaults = yield_leaderboard.completed_vaults + 1,
 total_yield_sol = yield_leaderboard.total_yield_sol + new.yield_earned_sol;
 end if;
 return new;
end; $$;
drop trigger if exists settlement_leaderboard on public.verifiable_proofs;
create trigger settlement_leaderboard after insert on public.verifiable_proofs
for each row execute function public.update_yield_leaderboard();
alter table public.verifiable_proofs enable row level security;
alter table public.yield_leaderboard enable row level security;
drop policy if exists public_read on public.verifiable_proofs;
create policy public_read on public.verifiable_proofs for select using (true);
drop policy if exists public_read on public.yield_leaderboard;
create policy public_read on public.yield_leaderboard for select using (true);
grant select on public.verifiable_proofs, public.yield_leaderboard to anon, authenticated;
revoke insert, update, delete on public.verifiable_proofs, public.yield_leaderboard from anon, authenticated;
create index if not exists proof_created_at on public.verifiable_proofs(created_at desc);
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='verifiable_proofs') then alter publication supabase_realtime add table public.verifiable_proofs; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='yield_leaderboard') then alter publication supabase_realtime add table public.yield_leaderboard; end if;
end $$;
