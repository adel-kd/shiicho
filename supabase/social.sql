-- Reactions/comments use real signed-in users. Demo engagement never changes proofs/yields.
alter table public.demo_feed_posts add column if not exists stake_sol numeric(12,4) not null default 0.3;
alter table public.demo_feed_posts add column if not exists achievement_percent integer not null default 100 check(achievement_percent between 0 and 100);
alter table public.demo_feed_posts add column if not exists route_points jsonb not null default '[]';
update public.demo_feed_posts set achievement_percent=case when status='completed' then 100 when status='in_progress' then 56 else 0 end;
update public.demo_feed_posts set route_points='[[-73.9732,40.7648],[-73.9714,40.7671],[-73.9692,40.7704],[-73.9661,40.7741],[-73.9638,40.7782],[-73.9668,40.7794],[-73.9699,40.7755],[-73.9730,40.7716],[-73.9760,40.7681],[-73.9732,40.7648]]' where challenge_type=2 and route_points='[]';
create table if not exists public.live_sessions (
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references auth.users(id) on delete cascade,
 host_name text not null,avatar_url text,wallet text not null,vault_address text,stake_sol numeric(20,9) not null default 0,
 title text not null check(char_length(title) between 1 and 80),start_nonce uuid not null unique,
 is_live boolean not null default true,heartbeat_at timestamptz not null default now(),created_at timestamptz not null default now()
);
alter table public.live_sessions enable row level security;
drop policy if exists live_read on public.live_sessions;
create policy live_read on public.live_sessions for select using(true);
-- Creation and metadata are server-verified. Hosts may stop or heartbeat their own sessions.
drop policy if exists live_update on public.live_sessions;
create policy live_update on public.live_sessions for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()) and not is_live);
grant select on public.live_sessions to anon,authenticated;
revoke insert,delete,update on public.live_sessions from anon,authenticated;
grant update(is_live) on public.live_sessions to authenticated;
create unique index if not exists one_live_session_per_owner on public.live_sessions(owner_id) where is_live;
create or replace function public.heartbeat_live_session(room_id uuid) returns void language plpgsql security definer set search_path=public as $$ begin update public.live_sessions set heartbeat_at=now() where id=room_id and owner_id=(select auth.uid()) and is_live;if not found then raise exception 'Room is not active or not yours';end if;end $$;
revoke all on function public.heartbeat_live_session(uuid) from public,anon;grant execute on function public.heartbeat_live_session(uuid) to authenticated;
create table if not exists public.live_signals (
 id bigint generated always as identity primary key,session_id uuid not null references public.live_sessions(id) on delete cascade,
 sender_id uuid not null references auth.users(id),recipient_id uuid not null references auth.users(id),
 kind text not null check(kind in ('join','offer','answer','candidate','leave')),payload jsonb not null default '{}',created_at timestamptz not null default now(),
 check(sender_id<>recipient_id)
);
alter table public.live_signals enable row level security;
drop policy if exists signals_read on public.live_signals;
create policy signals_read on public.live_signals for select to authenticated using(sender_id=(select auth.uid()) or recipient_id=(select auth.uid()));
drop policy if exists signals_insert on public.live_signals;
create policy signals_insert on public.live_signals for insert to authenticated with check(sender_id=(select auth.uid()) and exists(select 1 from public.live_sessions s where s.id=session_id and s.is_live and s.heartbeat_at>now()-interval '2 minutes' and (s.owner_id=sender_id or s.owner_id=recipient_id)));
grant select,insert on public.live_signals to authenticated;grant usage on sequence public.live_signals_id_seq to authenticated;
revoke all on public.live_signals from anon;
create or replace function public.cleanup_live_signals() returns trigger language plpgsql security definer set search_path=public as $$ begin delete from public.live_signals where created_at<now()-interval '15 minutes';return new;end $$;
drop trigger if exists prune_live_signals on public.live_signals;
create trigger prune_live_signals before insert on public.live_signals for each statement execute function public.cleanup_live_signals();
create or replace function public.end_live_signals() returns trigger language plpgsql security definer set search_path=public as $$ begin if not new.is_live then delete from public.live_signals where session_id=new.id;end if;return new;end $$;
drop trigger if exists close_live_signals on public.live_sessions;
create trigger close_live_signals after update of is_live on public.live_sessions for each row execute function public.end_live_signals();
create table if not exists public.post_likes (
 post_key text not null,user_id uuid not null references auth.users(id) on delete cascade,created_at timestamptz not null default now(),primary key(post_key,user_id)
);
create table if not exists public.post_comments (
 id uuid primary key default gen_random_uuid(),post_key text not null,user_id uuid not null references auth.users(id) on delete cascade,
 author_name text not null default '',avatar_url text,body text not null check(char_length(trim(body)) between 1 and 1000),created_at timestamptz not null default now()
);
create or replace function public.social_post_exists(k text) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.demo_feed_posts where 'demo:'||id=k) or exists(select 1 from public.verifiable_proofs where 'proof:'||id::text=k) or exists(select 1 from public.live_sessions where 'live:'||id::text=k);
$$;
alter table public.post_likes enable row level security;alter table public.post_comments enable row level security;
drop policy if exists likes_read on public.post_likes;
create policy likes_read on public.post_likes for select using(true);
drop policy if exists likes_add on public.post_likes;
create policy likes_add on public.post_likes for insert to authenticated with check(user_id=(select auth.uid()) and public.social_post_exists(post_key));
drop policy if exists likes_remove on public.post_likes;
create policy likes_remove on public.post_likes for delete to authenticated using(user_id=(select auth.uid()));
drop policy if exists comments_read on public.post_comments;
create policy comments_read on public.post_comments for select using(true);
drop policy if exists comments_add on public.post_comments;
create policy comments_add on public.post_comments for insert to authenticated with check(user_id=(select auth.uid()) and public.social_post_exists(post_key));
drop policy if exists comments_remove on public.post_comments;
create policy comments_remove on public.post_comments for delete to authenticated using(user_id=(select auth.uid()));
create or replace function public.set_comment_author() returns trigger language plpgsql security definer set search_path=public as $$
 declare meta jsonb;begin select raw_user_meta_data into meta from auth.users where id=new.user_id;
 new.created_at=now();new.author_name=coalesce((select display_name from public.profiles where id=new.user_id),meta->>'full_name','Member');new.avatar_url=coalesce(meta->>'avatar_url',meta->>'picture');return new;end $$;
drop trigger if exists comment_identity on public.post_comments;
create trigger comment_identity before insert on public.post_comments for each row execute function public.set_comment_author();
grant select on public.post_likes,public.post_comments to anon,authenticated;
grant insert,delete on public.post_likes,public.post_comments to authenticated;
revoke insert,update,delete on public.post_likes,public.post_comments from anon;revoke update on public.post_likes,public.post_comments from authenticated;
create index if not exists post_comments_post_created_idx on public.post_comments(post_key,created_at);
create or replace view public.post_engagement with (security_invoker=true) as select post_key,sum(like_count)::bigint as like_count,sum(comment_count)::bigint as comment_count from (
 select post_key,count(*) as like_count,0::bigint as comment_count from public.post_likes group by post_key union all select post_key,0::bigint,count(*) from public.post_comments group by post_key
) counts group by post_key;
grant select on public.post_engagement to anon,authenticated;
create or replace view public.community_achievements with (security_invoker=true) as select count(*) filter(where passed)::bigint as completed_vaults,coalesce(sum(amount_sol)filter(where passed),0) as completed_stake_sol,coalesce(sum(yield_earned_sol),0) as yield_earned_sol from public.verifiable_proofs;
grant select on public.community_achievements to anon,authenticated;
do $$ declare name text; begin foreach name in array array['post_likes','post_comments','live_sessions','live_signals'] loop if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=name) then execute format('alter publication supabase_realtime add table public.%I',name);end if;end loop;end $$;
