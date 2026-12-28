-- Fix function search_path, revoke RPC execution on trigger function, add missing FK index,
-- and wrap auth.uid() in (select auth.uid()) for RLS initplan performance.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create index if not exists idx_topic_progress_topic_id on public.topic_progress(topic_id);

-- Profiles policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Courses policies
drop policy if exists "Owners can view own courses or anyone can view public ready courses" on public.courses;
create policy "Owners can view own courses or anyone can view public ready courses"
  on public.courses for select
  using (
    (select auth.uid()) = owner_id
    or (visibility = 'public' and status = 'ready')
  );

drop policy if exists "Users can create own courses" on public.courses;
create policy "Users can create own courses"
  on public.courses for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can update own courses" on public.courses;
create policy "Owners can update own courses"
  on public.courses for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can delete own courses" on public.courses;
create policy "Owners can delete own courses"
  on public.courses for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- Chapters policies
drop policy if exists "Users can view chapters of accessible courses" on public.chapters;
create policy "Users can view chapters of accessible courses"
  on public.chapters for select
  using (
    exists (
      select 1 from public.courses c
      where c.id = chapters.course_id
        and (c.owner_id = (select auth.uid()) or (c.visibility = 'public' and c.status = 'ready'))
    )
  );

drop policy if exists "Owners can insert chapters for own courses" on public.chapters;
create policy "Owners can insert chapters for own courses"
  on public.chapters for insert
  to authenticated
  with check (
    exists (
      select 1 from public.courses c
      where c.id = chapters.course_id and c.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Owners can update chapters of own courses" on public.chapters;
create policy "Owners can update chapters of own courses"
  on public.chapters for update
  to authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = chapters.course_id and c.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Owners can delete chapters of own courses" on public.chapters;
create policy "Owners can delete chapters of own courses"
  on public.chapters for delete
  to authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = chapters.course_id and c.owner_id = (select auth.uid())
    )
  );

-- Topics policies
drop policy if exists "Users can view topics of accessible courses" on public.topics;
create policy "Users can view topics of accessible courses"
  on public.topics for select
  using (
    exists (
      select 1
      from public.chapters ch
      join public.courses c on c.id = ch.course_id
      where ch.id = topics.chapter_id
        and (c.owner_id = (select auth.uid()) or (c.visibility = 'public' and c.status = 'ready'))
    )
  );

drop policy if exists "Owners can insert topics for own courses" on public.topics;
create policy "Owners can insert topics for own courses"
  on public.topics for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.chapters ch
      join public.courses c on c.id = ch.course_id
      where ch.id = topics.chapter_id and c.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Owners can update topics of own courses" on public.topics;
create policy "Owners can update topics of own courses"
  on public.topics for update
  to authenticated
  using (
    exists (
      select 1
      from public.chapters ch
      join public.courses c on c.id = ch.course_id
      where ch.id = topics.chapter_id and c.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Owners can delete topics of own courses" on public.topics;
create policy "Owners can delete topics of own courses"
  on public.topics for delete
  to authenticated
  using (
    exists (
      select 1
      from public.chapters ch
      join public.courses c on c.id = ch.course_id
      where ch.id = topics.chapter_id and c.owner_id = (select auth.uid())
    )
  );

-- Enrollments policies
drop policy if exists "Users can view own enrollments" on public.enrollments;
create policy "Users can view own enrollments"
  on public.enrollments for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can enroll in accessible courses" on public.enrollments;
create policy "Users can enroll in accessible courses"
  on public.enrollments for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.courses c
      where c.id = enrollments.course_id
        and (c.owner_id = (select auth.uid()) or (c.visibility = 'public' and c.status = 'ready'))
    )
  );

drop policy if exists "Users can delete own enrollments" on public.enrollments;
create policy "Users can delete own enrollments"
  on public.enrollments for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Topic progress policies
drop policy if exists "Users can view own topic progress" on public.topic_progress;
create policy "Users can view own topic progress"
  on public.topic_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own topic progress for accessible topics" on public.topic_progress;
create policy "Users can insert own topic progress for accessible topics"
  on public.topic_progress for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.topics t
      join public.chapters ch on ch.id = t.chapter_id
      join public.courses c on c.id = ch.course_id
      where t.id = topic_progress.topic_id
        and (c.owner_id = (select auth.uid()) or (c.visibility = 'public' and c.status = 'ready'))
    )
  );

drop policy if exists "Users can update own topic progress" on public.topic_progress;
create policy "Users can update own topic progress"
  on public.topic_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
