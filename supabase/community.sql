-- Real profiles are private to their signed-in owner. Demo identities are fictional.
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check (char_length(display_name) between 1 and 60),
 bio text not null default '' check (char_length(bio) <= 240),
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists profile_owner_read on public.profiles;
create policy profile_owner_read on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists profile_owner_insert on public.profiles;
create policy profile_owner_insert on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists profile_owner_update on public.profiles;
create policy profile_owner_update on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
grant select, insert, update on public.profiles to authenticated;
revoke all on public.profiles from anon;
create table if not exists public.demo_profiles (
 id text primary key, display_name text not null, username text not null unique,
 bio text not null, avatar_color text not null default '#e9e9e5',
 avatar_url text generated always as ('/avatars/' || id || '.jpg') stored,
 is_demo boolean not null default true check (is_demo = true)
);
alter table public.demo_profiles add column if not exists avatar_url text generated always as ('/avatars/' || id || '.jpg') stored;
create table if not exists public.demo_feed_posts (
 id text primary key, profile_id text not null references public.demo_profiles(id),
 challenge_type smallint not null check(challenge_type between 1 and 5),
 task_title text not null, body text not null, metric text not null,
 status text not null check(status in ('completed','in_progress','planned')),
 created_at timestamptz not null default now()
);
alter table public.demo_profiles enable row level security;
alter table public.demo_feed_posts enable row level security;
drop policy if exists demo_public_read on public.demo_profiles;
create policy demo_public_read on public.demo_profiles for select using(true);
drop policy if exists demo_public_read on public.demo_feed_posts;
create policy demo_public_read on public.demo_feed_posts for select using(true);
grant select on public.demo_profiles,public.demo_feed_posts to anon,authenticated;
revoke insert,update,delete on public.demo_profiles,public.demo_feed_posts from anon,authenticated;
insert into public.demo_profiles(id,display_name,username,bio,avatar_color) values
('demo-01','Mina Park','mina.moves','A little stronger every morning.','#e4e8df'),
('demo-02','Abel Tesfaye','abel.study','Building a daily study habit.','#e5e2db'),
('demo-03','Sara Kim','sara.sunrise','Early mornings, clear intentions.','#e9e2da'),
('demo-04','Noah Reed','noah.reps','Small sets. Consistent progress.','#dfe5e7'),
('demo-05','Hana Bekele','hana.focus','More presence, fewer distractions.','#e8e2e7'),
('demo-06','Leo Martins','leo.outside','Finding my pace outdoors.','#e0e6de'),
('demo-07','Aisha Omar','aisha.learns','One chapter at a time.','#e7e3dc'),
('demo-08','Daniel Cho','daniel.dawn','Show up before the day gets busy.','#e1e5ea'),
('demo-09','Liya Alem','liya.strong','Movement is a promise to myself.','#e7dfdf'),
('demo-10','Oliver Chen','oliver.offline','Protecting my attention.','#e3e4dd'),
('demo-11','Ruth Mensah','ruth.together','Better habits with good company.','#e8e1d7'),
('demo-12','Yuki Sato','yuki.steps','Progress over perfection.','#e0e4e8')
on conflict(id) do nothing;
insert into public.demo_feed_posts(id,profile_id,challenge_type,task_title,body,metric,status,created_at) values
('post-01','demo-01',2,'Morning run','A quiet route and a clear head. Kept my promise today.','5.00 km · 32 min','completed',now()-interval '12 minutes'),
('post-02','demo-02',1,'Deep work','Finished the chapter I kept putting off.','45 min focused','completed',now()-interval '24 minutes'),
('post-03','demo-03',3,'Sunrise check-in','Phone down, curtains open. A good start.','07:00 wake-up','completed',now()-interval '38 minutes'),
('post-04','demo-04',4,'Bodyweight session','Working through my second round.','2 of 3 rounds','in_progress',now()-interval '48 minutes'),
('post-05','demo-05',1,'Phone-free focus','One hour with no scrolling. More of this, please.','60 min phone-free','completed',now()-interval '1 hour'),
('post-06','demo-06',2,'Easy afternoon run','Not chasing a record. Just getting outside.','3.20 km · easy pace','completed',now()-interval '2 hours'),
('post-07','demo-07',1,'Exam preparation','Two study blocks and a well-earned break.','2 × 25 min','completed',now()-interval '3 hours'),
('post-08','demo-08',3,'Morning routine','Starting tomorrow with one small commitment.','06:30 planned','planned',now()-interval '4 hours'),
('post-09','demo-09',4,'Squat practice','Finished all three rounds. Keeping it consistent.','3 × 10 reps','completed',now()-interval '5 hours'),
('post-10','demo-10',1,'Offline evening','Trading the feed for a book tonight.','90 min focus','in_progress',now()-interval '6 hours'),
('post-11','demo-11',5,'Study meetup','Showing up for a shared study session.','Campus meetup','planned',now()-interval '7 hours'),
('post-12','demo-12',2,'Weekend movement','A short run still counts as showing up.','2.50 km · 19 min','completed',now()-interval '8 hours')
on conflict(id) do nothing;
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='demo_profiles') then alter publication supabase_realtime add table public.demo_profiles; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='demo_feed_posts') then alter publication supabase_realtime add table public.demo_feed_posts; end if;
end $$;
