-- eduAI initial schema, indexes, triggers, and Row Level Security (RLS) policies

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Courses
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text check (description is null or char_length(description) <= 2000),
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  categories text[] not null default '{}',
  requested_chapter_count integer not null check (requested_chapter_count between 1 and 20),
  include_video boolean not null default false,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  status text not null default 'draft' check (status in ('draft', 'generating', 'ready', 'failed')),
  error_message text,
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists idx_courses_owner_id on public.courses(owner_id);
create index if not exists idx_courses_visibility_status on public.courses(visibility, status);
create index if not exists idx_courses_created_at on public.courses(created_at desc);

-- 3. Chapters
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  summary text not null default '',
  position integer not null check (position >= 1),
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes >= 0),
  unique (course_id, position)
);

create index if not exists idx_chapters_course_id on public.chapters(course_id);

-- 4. Topics
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  summary text not null default '',
  learning_objectives text[] not null default '{}',
  lesson_content text not null default '',
  video_url text,
  video_suggestion text,
  position integer not null check (position >= 1),
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes >= 0),
  unique (chapter_id, position)
);

create index if not exists idx_topics_chapter_id on public.topics(chapter_id);

-- 5. Enrollments
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create index if not exists idx_enrollments_user_id on public.enrollments(user_id);
create index if not exists idx_enrollments_course_id on public.enrollments(course_id);

-- 6. Topic Progress
create table if not exists public.topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, topic_id)
);

create index if not exists idx_topic_progress_user_topic on public.topic_progress(user_id, topic_id);

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_courses_updated_at on public.courses;
create trigger trg_courses_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

drop trigger if exists trg_topic_progress_updated_at on public.topic_progress;
create trigger trg_topic_progress_updated_at
  before update on public.topic_progress
  for each row execute function public.set_updated_at();

-- Auto-create profile row on auth.users insert
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(coalesce(new.email, 'Learner'), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enable Row Level Security on all user-owned tables
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.chapters enable row level security;
alter table public.topics enable row level security;
alter table public.enrollments enable row level security;
alter table public.topic_progress enable row level security;

-- Profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Courses policies
create policy "Owners can view own courses or anyone can view public ready courses"
  on public.courses for select
  using (
    auth.uid() = owner_id
    or (visibility = 'public' and status = 'ready')
  );

create policy "Users can create own courses"
  on public.courses for insert
  with check (auth.uid() = owner_id);

create policy "Owners can update own courses"
  on public.courses for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Owners can delete own courses"
  on public.courses for delete
  using (auth.uid() = owner_id);

-- Chapters policies (follow parent course ownership or public+ready visibility)
create policy "Users can view chapters of accessible courses"
  on public.chapters for select
  using (
    exists (
      select 1 from public.courses c
      where c.id = chapters.course_id
        and (c.owner_id = auth.uid() or (c.visibility = 'public' and c.status = 'ready'))
    )
  );

create policy "Owners can insert chapters for own courses"
  on public.chapters for insert
  with check (
    exists (
      select 1 from public.courses c
      where c.id = chapters.course_id and c.owner_id = auth.uid()
    )
  );

create policy "Owners can update chapters of own courses"
  on public.chapters for update
  using (
    exists (
      select 1 from public.courses c
      where c.id = chapters.course_id and c.owner_id = auth.uid()
    )
  );

create policy "Owners can delete chapters of own courses"
  on public.chapters for delete
  using (
    exists (
      select 1 from public.courses c
      where c.id = chapters.course_id and c.owner_id = auth.uid()
    )
  );

-- Topics policies (follow parent chapter -> course)
create policy "Users can view topics of accessible courses"
  on public.topics for select
  using (
    exists (
      select 1
      from public.chapters ch
      join public.courses c on c.id = ch.course_id
      where ch.id = topics.chapter_id
        and (c.owner_id = auth.uid() or (c.visibility = 'public' and c.status = 'ready'))
    )
  );

create policy "Owners can insert topics for own courses"
  on public.topics for insert
  with check (
    exists (
      select 1
      from public.chapters ch
      join public.courses c on c.id = ch.course_id
      where ch.id = topics.chapter_id and c.owner_id = auth.uid()
    )
  );

create policy "Owners can update topics of own courses"
  on public.topics for update
  using (
    exists (
      select 1
      from public.chapters ch
      join public.courses c on c.id = ch.course_id
      where ch.id = topics.chapter_id and c.owner_id = auth.uid()
    )
  );

create policy "Owners can delete topics of own courses"
  on public.topics for delete
  using (
    exists (
      select 1
      from public.chapters ch
      join public.courses c on c.id = ch.course_id
      where ch.id = topics.chapter_id and c.owner_id = auth.uid()
    )
  );

-- Enrollments policies
create policy "Users can view own enrollments"
  on public.enrollments for select
  using (auth.uid() = user_id);

create policy "Users can enroll in accessible courses"
  on public.enrollments for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.courses c
      where c.id = enrollments.course_id
        and (c.owner_id = auth.uid() or (c.visibility = 'public' and c.status = 'ready'))
    )
  );

create policy "Users can delete own enrollments"
  on public.enrollments for delete
  using (auth.uid() = user_id);

-- Topic progress policies
create policy "Users can view own topic progress"
  on public.topic_progress for select
  using (auth.uid() = user_id);

create policy "Users can insert own topic progress for accessible topics"
  on public.topic_progress for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.topics t
      join public.chapters ch on ch.id = t.chapter_id
      join public.courses c on c.id = ch.course_id
      where t.id = topic_progress.topic_id
        and (c.owner_id = auth.uid() or (c.visibility = 'public' and c.status = 'ready'))
    )
  );

create policy "Users can update own topic progress"
  on public.topic_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
