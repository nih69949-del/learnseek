-- LearnSeek database update: lighter visitor counter, suggestion limits, video library.
-- Changes only learnseek_ tables and functions.

-- ---------- Visitor counter ----------
drop function if exists public.learnseek_visit(uuid);
drop function if exists public.learnseek_visitor_count();

create table if not exists public.learnseek_totals (name text primary key, value bigint not null default 0);
alter table public.learnseek_totals enable row level security;
insert into public.learnseek_totals (name, value)
  values ('visitors', (select count(*) from public.learnseek_visitors)) on conflict (name) do nothing;

create or replace function public.learnseek_counts()
returns json language sql security definer set search_path = '' stable as $$
  select json_build_object(
    'total', (select value from public.learnseek_totals where name = 'visitors'),
    'active', (select count(*) from public.learnseek_presence where last_seen > now() - interval '110 seconds'));
$$;

create or replace function public.learnseek_ping(visitor uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare added int;
begin
  insert into public.learnseek_visitors (id) values (visitor) on conflict (id) do nothing;
  get diagnostics added = row_count;
  if added > 0 then
    update public.learnseek_totals set value = value + 1 where name = 'visitors';
  end if;
  insert into public.learnseek_presence (id, last_seen) values (visitor, now())
    on conflict (id) do update set last_seen = now();
  if random() < 0.02 then
    delete from public.learnseek_presence where last_seen < now() - interval '1 hour';
  end if;
  return public.learnseek_counts();
end; $$;

-- ---------- Suggestions: per-minute and per-day limits ----------
create or replace function public.learnseek_suggest(p_text text, p_kind text, p_contact text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if char_length(trim(coalesce(p_text, ''))) < 3 then return false; end if;
  if (select count(*) from public.learnseek_suggestions where created_at > now() - interval '1 minute') >= 10
     or (select count(*) from public.learnseek_suggestions where created_at > now() - interval '1 day') >= 300 then
    return false;
  end if;
  insert into public.learnseek_suggestions (text, kind, contact)
  values (left(trim(p_text), 1000), case when p_kind in ('idea','problem','other') then p_kind else 'idea' end,
          nullif(left(trim(coalesce(p_contact, '')), 120), ''));
  return true;
end; $$;

-- ---------- Video library ----------
create table if not exists public.learnseek_channels (
  handle text primary key,
  expect text not null,          -- word the channel's real name must contain, so a wrong handle is never imported
  style text not null default 'other',
  level text not null default 'intermediate',
  channel_id text unique,
  title text,
  uploads text,
  subscribers bigint,
  next_page text,
  backfilled boolean not null default false,
  checked_at timestamptz,
  error text
);
alter table public.learnseek_channels enable row level security;

create table if not exists public.learnseek_videos (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{11}$'),
  channel_id text not null references public.learnseek_channels(channel_id) on delete cascade,
  title text not null,
  description text,
  thumbnail text,
  duration_sec int not null,
  views bigint,
  published_at timestamptz,
  level text not null,
  style text not null,
  exam boolean not null default false,
  refreshed_at timestamptz not null default now(),
  tsv tsvector generated always as (
    setweight(to_tsvector('english'::regconfig, title), 'A') ||
    setweight(to_tsvector('english'::regconfig, coalesce(description, '')), 'D')) stored
);
alter table public.learnseek_videos enable row level security;
create index if not exists learnseek_videos_tsv on public.learnseek_videos using gin (tsv);
create index if not exists learnseek_videos_refreshed on public.learnseek_videos (refreshed_at);
create index if not exists learnseek_videos_channel on public.learnseek_videos (channel_id);

create or replace function public.learnseek_search(
  p_q text default '', p_length text default null, p_level text default null, p_style text default null,
  p_exam boolean default false, p_gems boolean default false, p_sort text default 'best', p_offset int default 0)
returns json language plpgsql security definer set search_path = '' stable as $$
declare
  has_any int := (select count(*) from (select 1 from public.learnseek_videos limit 1) z);
  tsq tsquery := plainto_tsquery('english'::regconfig, left(coalesce(p_q, ''), 150));
  rows json;
begin
  if numnode(tsq) = 0 then return json_build_object('library', has_any, 'results', '[]'::json); end if;
  -- Every word if any video has them all; otherwise videos with some of the words, best first.
  if not exists (select 1 from public.learnseek_videos where tsv @@ tsq) then
    tsq := replace(tsq::text, '&', '|')::tsquery;
  end if;
  select json_agg(json_build_object('id', id, 'title', title, 'description', left(description, 200),
      'thumbnail', thumbnail, 'durationSec', duration_sec, 'views', views, 'creator', creator,
      'subscribers', subscribers, 'level', level, 'style', style, 'exam', exam) order by n)
  into rows from (
    select v.*, c.title as creator, c.subscribers, row_number() over (order by
        case when p_sort = 'shortest' then v.duration_sec end asc nulls last,
        case when p_sort = 'views' then v.views end desc nulls last,
        ts_rank(v.tsv, tsq, 1) * (1 + ln(1 + coalesce(v.views, 0)) / 20) desc, v.id) as n
    from public.learnseek_videos v join public.learnseek_channels c on c.channel_id = v.channel_id
    where v.tsv @@ tsq
      and (p_length is null or (p_length = 'short' and v.duration_sec < 300)
        or (p_length = 'medium' and v.duration_sec between 300 and 1200)
        or (p_length = 'long' and v.duration_sec > 1200))
      and (p_level is null or v.level = p_level)
      and (p_style is null or v.style = p_style)
      and (not coalesce(p_exam, false) or v.exam)
      and (not coalesce(p_gems, false) or c.subscribers < 100000)
    order by n limit 24 offset least(greatest(coalesce(p_offset, 0), 0), 480)) t;
  return json_build_object('library', has_any, 'results', coalesce(rows, '[]'::json));
end; $$;

-- ---------- Library sync (only the sync function's private key can call these) ----------
create table if not exists public.learnseek_sync (one boolean primary key default true check (one), started_at timestamptz not null default 'epoch');
alter table public.learnseek_sync enable row level security;
insert into public.learnseek_sync default values on conflict do nothing;

-- Lets one run start every 10 minutes at most, so calling the sync address over and over does nothing.
create or replace function public.learnseek_sync_claim() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.learnseek_sync set started_at = now() where started_at < now() - interval '10 minutes';
  return found;
end; $$;

create or replace function public.learnseek_sync_plan() returns json
language sql security definer set search_path = '' stable as $$
  select json_build_object(
    'videos', (select count(*) from public.learnseek_videos),
    'resolve', coalesce((select json_agg(json_build_object('handle', handle, 'expect', expect)) from public.learnseek_channels where channel_id is null and error is null), '[]'::json),
    'channels', coalesce((select json_agg(json_build_object('id', channel_id, 'uploads', uploads, 'style', style, 'level', level,
        'next', next_page, 'backfilled', backfilled, 'due', checked_at is null or checked_at < now() - interval '20 hours') order by random())
        from public.learnseek_channels where channel_id is not null), '[]'::json),
    'stale', coalesce((select json_agg(id) from (select id from public.learnseek_videos
        where refreshed_at < now() - interval '20 days' order by refreshed_at limit 10000) s), '[]'::json));
$$;

create or replace function public.learnseek_sync_channel(p json) returns void
language sql security definer set search_path = '' as $$
  update public.learnseek_channels set
    channel_id = coalesce(p->>'id', channel_id), title = coalesce(p->>'title', title), uploads = coalesce(p->>'uploads', uploads),
    subscribers = coalesce((p->>'subscribers')::bigint, subscribers), error = p->>'error'
  where handle = p->>'handle' or channel_id = p->>'id';
$$;

create or replace function public.learnseek_sync_videos(p_channel text, p_videos json, p_next text, p_backfill boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.learnseek_videos (id, channel_id, title, description, thumbnail, duration_sec, views, published_at, level, style, exam)
  select id, p_channel, title, description, thumbnail, duration_sec, views, published_at, level, style, exam
  from json_to_recordset(p_videos) as v(id text, title text, description text, thumbnail text, duration_sec int, views bigint,
    published_at timestamptz, level text, style text, exam boolean)
  on conflict (id) do update set title = excluded.title, description = excluded.description, thumbnail = excluded.thumbnail,
    duration_sec = excluded.duration_sec, views = excluded.views, refreshed_at = now();
  if p_backfill then
    update public.learnseek_channels set next_page = p_next, backfilled = p_next is null where channel_id = p_channel;
  else
    update public.learnseek_channels set checked_at = now() where channel_id = p_channel;
  end if;
end; $$;

-- Updates older videos, and drops any that YouTube no longer returns (deleted or made private).
create or replace function public.learnseek_sync_refresh(p_asked json, p_videos json) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.learnseek_videos t set title = v.title, description = v.description, thumbnail = v.thumbnail,
    duration_sec = v.duration_sec, views = v.views, refreshed_at = now()
  from json_to_recordset(p_videos) as v(id text, title text, description text, thumbnail text, duration_sec int, views bigint) where t.id = v.id;
  delete from public.learnseek_videos where id in (select json_array_elements_text(p_asked))
    and id not in (select x->>'id' from json_array_elements(p_videos) x);
end; $$;

-- ---------- Who can call what ----------
revoke all on function public.learnseek_ping(uuid), public.learnseek_counts(), public.learnseek_suggest(text,text,text),
  public.learnseek_search(text,text,text,text,boolean,boolean,text,int), public.learnseek_sync_claim(), public.learnseek_sync_plan(),
  public.learnseek_sync_channel(json), public.learnseek_sync_videos(text,json,text,boolean), public.learnseek_sync_refresh(json,json)
  from public, anon, authenticated;
grant execute on function public.learnseek_ping(uuid), public.learnseek_counts(), public.learnseek_suggest(text,text,text),
  public.learnseek_search(text,text,text,text,boolean,boolean,text,int) to anon;
grant execute on function public.learnseek_sync_claim(), public.learnseek_sync_plan(), public.learnseek_sync_channel(json),
  public.learnseek_sync_videos(text,json,text,boolean), public.learnseek_sync_refresh(json,json) to service_role;

-- ---------- Starting channels ----------
insert into public.learnseek_channels (handle, expect, style, level) values
  ('khanacademy','khan academy','whiteboard','intermediate'), ('crashcourse','crashcourse','animation','beginner'),
  ('AmoebaSisters','amoeba','animation','beginner'), ('TEDEd','ted-ed','animation','beginner'),
  ('3blue1brown','3blue1brown','animation','advanced'), ('ProfessorDaveExplains','professor dave','lecture','intermediate'),
  ('TheOrganicChemistryTutor','organic chemistry','whiteboard','intermediate'), ('NinjaNerdOfficial','ninja nerd','whiteboard','advanced'),
  ('bozemanscience','bozeman','lecture','intermediate'), ('TylerDeWitt','tyler dewitt','demo','beginner'),
  ('kurzgesagt','kurzgesagt','animation','beginner'), ('veritasium','veritasium','demo','intermediate'),
  ('smartereveryday','smarter','demo','beginner'), ('minutephysics','minutephysics','animation','intermediate'),
  ('MinuteEarth','minuteearth','animation','beginner'), ('scishow','scishow','other','beginner'),
  ('besmart','be smart','other','beginner'), ('pbsspacetime','space time','lecture','advanced'),
  ('PBSEons','eons','other','beginner'), ('numberphile','numberphile','whiteboard','intermediate'),
  ('Computerphile','computerphile','whiteboard','intermediate'), ('periodicvideos','periodic','demo','beginner'),
  ('sixtysymbols','sixty symbols','lecture','intermediate'), ('NileRed','nilered','demo','intermediate'),
  ('mitocw','mit open','lecture','advanced'), ('stanfordonline','stanford','lecture','advanced'),
  ('YaleCourses','yale','lecture','advanced'), ('patrickjmt','patrick','whiteboard','intermediate'),
  ('ProfessorLeonard','leonard','lecture','intermediate'), ('blackpenredpen','blackpen','whiteboard','advanced'),
  ('eddiewoo','eddie woo','whiteboard','intermediate'), ('NancyPi','nancypi','whiteboard','beginner'),
  ('DrTrefor','trefor','lecture','advanced'), ('MathAntics','math antics','animation','beginner'),
  ('statquest','statquest','animation','intermediate'), ('Mathologer','mathologer','animation','advanced'),
  ('freecodecamp','freecodecamp','lecture','beginner'), ('programmingwithmosh','mosh','lecture','beginner'),
  ('coreyms','corey','lecture','intermediate'), ('Fireship','fireship','animation','intermediate'),
  ('TheCodingTrain','coding train','demo','beginner'), ('cs50','cs50','lecture','beginner'),
  ('BroCodez','bro code','lecture','beginner'), ('TraversyMedia','traversy','lecture','intermediate'),
  ('NetNinja','net ninja','lecture','beginner'), ('NeetCode','neetcode','whiteboard','advanced'),
  ('sentdex','sentdex','lecture','intermediate'), ('heimlershistory','heimler','lecture','intermediate'),
  ('OverSimplified','oversimplified','animation','beginner'), ('SimpleHistory','simple history','animation','beginner'),
  ('JacobClifford','jacob clifford','lecture','intermediate'), ('EconplusDal','econplus','whiteboard','intermediate'),
  ('MRUniversity','marginal revolution','animation','intermediate'), ('osmosis','osmosis','animation','advanced'),
  ('armandohasudungan','armando','whiteboard','advanced'), ('FuseSchool','fuseschool','animation','beginner'),
  ('freesciencelessons','freesciencelessons','lecture','beginner'), ('CognitoEdu','cognito','animation','beginner'),
  ('thinkingfortress','thinking fortress','animation','beginner'), ('FlippingPhysics','flipping physics','demo','intermediate'),
  ('MichelvanBiezen','michel van biezen','whiteboard','intermediate'), ('LearnEngineering','learn engineering','animation','intermediate'),
  ('Lesics','lesics','animation','intermediate'), ('TheEfficientEngineer','efficient engineer','animation','advanced'),
  ('PracticalEngineeringChannel','practical engineering','demo','intermediate'), ('engineerguyvideo','engineerguy','demo','intermediate'),
  ('Leah4sci','leah4sci','whiteboard','intermediate'), ('MelissaMaribel','melissa maribel','whiteboard','beginner'),
  ('theschooloflifetv','school of life','animation','beginner'), ('easygerman','easy german','other','beginner'),
  ('EasySpanish','easy spanish','other','beginner'), ('bbclearningenglish','bbc learning','lecture','beginner'),
  ('natgeo','national geographic','other','beginner'), ('NASA','nasa','other','beginner'),
  ('deepskyvideos','deep sky','other','intermediate'), ('RealEngineering','real engineering','animation','intermediate'),
  ('BranchEducation','branch education','animation','intermediate'), ('BenEater','ben eater','demo','advanced')
on conflict (handle) do nothing;
