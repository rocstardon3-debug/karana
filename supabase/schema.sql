-- Nova English AI — Supabase / PostgreSQL schema with Row Level Security.
--
-- The app ships with a zero-configuration SQLite store so it runs anywhere.
-- To host learning data in your own Supabase project instead, run this file in
-- the Supabase SQL editor (Database → SQL editor → New query) and set
-- SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY for backend jobs. User identity is
-- provided by Supabase Auth (auth.users).

create extension if not exists "pgcrypto";

/* --------------------------------- Identity -------------------------------- */

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text,
  native_language text not null default 'telugu'
    check (native_language in ('telugu','hindi','tamil','kannada','malayalam','english')),
  level text not null default 'beginner'
    check (level in ('beginner','elementary','intermediate','advanced')),
  goal text not null default 'speak_fluently'
    check (goal in ('speak_fluently','improve_grammar','improve_pronunciation','improve_vocabulary','interview_prep')),
  daily_minutes integer not null default 10 check (daily_minutes between 5 and 60),
  role text not null default 'learner' check (role in ('learner','admin')),
  plan text not null default 'free' check (plan in ('free','premium')),
  theme text not null default 'dark' check (theme in ('light','dark','system')),
  accent text not null default 'american' check (accent in ('american','british')),
  voice_speed numeric(3,2) not null default 0.95,
  english_only boolean not null default true,
  reminders boolean not null default true,
  onboarding_complete boolean not null default false,
  streak integer not null default 0,
  longest_streak integer not null default 0,
  last_active_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);

-- Admin check without recursive RLS evaluation.
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

/* ------------------------------ Learning plans ----------------------------- */

create table if not exists public.learning_plans (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  focus_areas jsonb not null default '[]'::jsonb,
  daily_minutes integer not null default 10,
  weeks integer not null default 4,
  created_at timestamptz not null default now()
);
create index if not exists learning_plans_user_idx on public.learning_plans (user_id);

/* --------------------------------- Content -------------------------------- */

create table if not exists public.courses (
  id bigserial primary key,
  slug text unique not null,
  title text not null,
  level text not null check (level in ('beginner','elementary','intermediate','advanced')),
  description text not null default '',
  accent text,
  order_index integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id bigserial primary key,
  course_id bigint not null references public.courses (id) on delete cascade,
  slug text unique not null,
  title text not null,
  level text not null check (level in ('beginner','elementary','intermediate','advanced')),
  skill text not null default 'speaking',
  duration_min integer not null default 8,
  summary text not null default '',
  content jsonb not null default '{}'::jsonb,
  order_index integer not null default 0,
  published boolean not null default true
);
create index if not exists lessons_course_idx on public.lessons (course_id, order_index);

create table if not exists public.vocabulary (
  id bigserial primary key,
  word text not null,
  meaning text not null,
  phonetic text,
  example text,
  translations jsonb not null default '{}'::jsonb,
  synonyms jsonb not null default '[]'::jsonb,
  antonyms jsonb not null default '[]'::jsonb,
  level text not null default 'beginner',
  category text not null default 'general',
  created_at timestamptz not null default now(),
  unique (word)
);

create table if not exists public.quizzes (
  id bigserial primary key,
  lesson_id bigint references public.lessons (id) on delete cascade,
  title text not null,
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.achievements (
  code text primary key,
  title text not null,
  description text not null default '',
  icon text,
  threshold integer not null default 1
);

/* ------------------------------ User activity ------------------------------ */

create table if not exists public.quiz_results (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  quiz_id bigint not null references public.quizzes (id) on delete cascade,
  score integer not null default 0,
  total integer not null default 0,
  answers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists quiz_results_user_idx on public.quiz_results (user_id, quiz_id);

create table if not exists public.conversations (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null default 'teacher'
    check (mode in ('teacher','speaking_partner','grammar_teacher','interview_coach','casual','professional')),
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists conversations_user_idx on public.conversations (user_id, updated_at desc);

create table if not exists public.messages (
  id bigserial primary key,
  conversation_id bigint not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  content text not null,
  corrections jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

create table if not exists public.speaking_sessions (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  scenario_id bigint,
  prompt text not null default '',
  transcript text not null default '',
  feedback jsonb not null default '{}'::jsonb,
  score integer,
  seconds integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists speaking_sessions_user_idx on public.speaking_sessions (user_id, created_at desc);

create table if not exists public.grammar_feedback (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  original text not null,
  corrected text not null,
  natural text,
  explanation text,
  issues jsonb not null default '[]'::jsonb,
  source text not null default 'rules' check (source in ('ai','rules')),
  created_at timestamptz not null default now()
);
create index if not exists grammar_feedback_user_idx on public.grammar_feedback (user_id, created_at desc);

create table if not exists public.learning_progress (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  item_type text not null check (item_type in ('lesson','vocabulary','quiz','speaking','listening','reading','writing','pronunciation')),
  item_id bigint not null,
  status text not null default 'started' check (status in ('started','completed')),
  score integer,
  minutes integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);
create index if not exists learning_progress_user_idx on public.learning_progress (user_id, item_type);

create table if not exists public.user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  code text not null references public.achievements (code) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, code)
);

create table if not exists public.subscriptions (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free','premium')),
  status text not null default 'active' check (status in ('active','trialing','past_due','canceled')),
  provider text not null default 'none',
  provider_reference text,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists subscriptions_user_idx on public.subscriptions (user_id, status);

create table if not exists public.announcements (
  id bigserial primary key,
  title text not null,
  body text not null,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

/* ------------------------------- RLS policies ------------------------------ */

alter table public.profiles enable row level security;
alter table public.learning_plans enable row level security;
alter table public.quiz_results enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.speaking_sessions enable row level security;
alter table public.grammar_feedback enable row level security;
alter table public.learning_progress enable row level security;
alter table public.user_achievements enable row level security;
alter table public.subscriptions enable row level security;

alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.vocabulary enable row level security;
alter table public.quizzes enable row level security;
alter table public.achievements enable row level security;
alter table public.announcements enable row level security;
alter table public.app_settings enable row level security;

-- Profiles: owners read/update their own row; admins read all; role changes are admin-only.
create policy "profiles self read" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "profiles self update" on public.profiles for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());
create policy "profiles self insert" on public.profiles for insert with check (auth.uid() = id);

-- Private learner records: strictly the owning user (admins may read for support).
do $$
declare t text;
begin
  foreach t in array array['learning_plans','quiz_results','conversations','messages','speaking_sessions','grammar_feedback','learning_progress','user_achievements','subscriptions']
  loop
    execute format('create policy %I on public.%I for select using (auth.uid() = user_id or public.is_admin())', t || ' owner read', t);
    execute format('create policy %I on public.%I for insert with check (auth.uid() = user_id)', t || ' owner insert', t);
    execute format('create policy %I on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t || ' owner update', t);
    execute format('create policy %I on public.%I for delete using (auth.uid() = user_id)', t || ' owner delete', t);
  end loop;
end $$;

-- Published content is readable by any signed-in learner; only admins may write.
do $$
declare t text;
begin
  foreach t in array array['courses','lessons','vocabulary','quizzes','achievements','announcements']
  loop
    execute format('create policy %I on public.%I for select using (true)', t || ' public read', t);
    execute format('create policy %I on public.%I for all using (public.is_admin()) with check (public.is_admin())', t || ' admin write', t);
  end loop;
end $$;

create policy "app settings admin only" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

/* Keep updated_at fresh. */
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists conversations_touch on public.conversations;
create trigger conversations_touch before update on public.conversations
  for each row execute function public.touch_updated_at();

/* Create a profile automatically for every new auth user. */
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)), new.email)
  on conflict (id) do nothing;
  insert into public.subscriptions (user_id, plan, status, provider) values (new.id, 'free', 'active', 'none');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
