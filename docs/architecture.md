# eduAI — Architecture & Implementation Plan

## 1. Product Summary

**eduAI** is an AI-powered learning platform where authenticated learners can:
- Create an account, sign in, and manage their profile.
- Generate structured, multi-chapter courses using Google Gemini (`@google/genai`).
- Review generated course overviews, chapters, and topics.
- Read lessons, mark topics complete, and resume via **Continue Learning**.
- Explicitly publish/unpublish courses and browse public courses in **Explore**.

### Scope Boundaries (MVP)
- **No fake video generation/streaming:** The "Include Video" toggle adds structured video resource suggestions/slots or allow-listed external video URLs only.
- **No fake billing:** `/app/billing` renders a truthful "Billing will be available later" state until payment provider and plan rules are defined.
- **No unnecessary infrastructure:** No Redis, vector DB, n8n, or separate Python backend.

---

## 2. Architecture Diagram

```text
Browser (Next.js App Router UI)
       |
       | Supabase Auth session (HTTP-only cookies via @supabase/ssr)
       v
Next.js Server Components / Route Handlers / Server Actions
       |                                \
       | authenticated user_id           \ server-only (GEMINI_API_KEY)
       v                                  v
Supabase Postgres + RLS             Google Gemini API (@google/genai)
       ^                                  |
       |                                  | structured JSON responseSchema
       |                                  v
       +---- validated course data <----- Zod runtime validation
```

---

## 3. Route Map

### Public Routes
- `/` — Landing page (headline, benefits, features, product preview, CTA, footer)
- `/login` — Sign-in form + password recovery link
- `/signup` — Account registration
- `/forgot-password` & `/reset-password` — Password recovery flow
- `/auth/callback` — Supabase PKCE/OAuth/email confirmation callback

### Protected Routes (`/app/*`, enforced server-side)
- `/app` — Learner dashboard (welcome, Continue Learning, recent courses, empty/loading states)
- `/app/courses/new` — AI course creation form
- `/app/courses/[courseId]` — Course overview, metadata, publish toggle, chapters & topics roadmap
- `/app/courses/[courseId]/learn/[topicId]` — Topic reader (safe Markdown, objectives, Mark Complete, Next Topic)
- `/app/my-learning` — Owned/enrolled courses with persisted progress
- `/app/explore` — Public, ready courses with search & category/difficulty filters
- `/app/profile` — Display name, account info, logout
- `/app/billing` — Truthful future-feature state

---

## 4. Database Schema & RLS Plan

Tables in `supabase/migrations/`:
1. `profiles` (`id` PK -> `auth.users.id`, `display_name`, `avatar_url`, timestamps)
2. `courses` (`id`, `owner_id`, `title`, `description`, `difficulty`, `categories`, `requested_chapter_count`, `include_video`, `visibility`, `status`, `estimated_minutes`, timestamps, `published_at`)
3. `chapters` (`id`, `course_id`, `title`, `summary`, `position`, `estimated_minutes`)
4. `topics` (`id`, `chapter_id`, `title`, `summary`, `learning_objectives`, `lesson_content`, `video_url`, `video_suggestion`, `position`, `estimated_minutes`)
5. `enrollments` (`id`, `user_id`, `course_id`, `created_at`)
6. `topic_progress` (`id`, `user_id`, `topic_id`, `completed`, `completed_at`, `updated_at`)

### RLS Rules
- `profiles`: user can select/update only `auth.uid() = id`.
- `courses`: owner (`auth.uid() = owner_id`) can select/insert/update/delete; others can select only when `visibility = 'public' AND status = 'ready'`.
- `chapters` & `topics`: inherit access from parent `course` (owner or public+ready).
- `enrollments` & `topic_progress`: user can select/insert/update/delete only `auth.uid() = user_id`.

---

## 5. Security Baseline (OWASP Top 10 2025)
- **Secrets:** `GEMINI_API_KEY` and `SUPABASE_SECRET_KEY` are strictly server-only (never `NEXT_PUBLIC_`).
- **Auth & IDOR:** Server verifies session via `supabase.auth.getUser()` on every protected route/API; `owner_id` always comes from verified session, never client payload.
- **Validation:** Zod validates all form inputs, route params, and Gemini JSON outputs.
- **XSS / Prompt Injection:** AI output is treated as untrusted data; Markdown rendered safely without raw HTML (`dangerouslySetInnerHTML` avoided); user course text is delimited as data in prompts.
- **Rate Limiting:** Server-side per-user/IP rate limit on `/api/courses/generate` and idempotency/duplicate-submission protection.
- **Headers & Embeds:** Security headers (CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) in `next.config.ts`; strict host allow-list for optional video URLs.

---

## 6. Performance & Testing Plan
- **Performance:** Server Components by default; `next/font` (`Plus Jakarta Sans` / `Inter`); targeted DB indexes; selective column queries; no caching of private user data across users.
- **Testing:**
  - **Vitest + RTL:** Zod schemas, progress calculation, rate limiter, mocked Gemini responses (valid, malformed, truncated, empty, provider error), and form validation.
  - **Playwright:** Public landing, auth redirect protection, course creation/learning flows (with mocked/testable hooks where needed).
  - **RLS Verification:** SQL/integration test script verifying two-user isolation.

---

## 7. Assumptions & Defaults
- Brand name: **eduAI** (centralized in `src/lib/config/brand.ts`).
- Default Gemini model: `gemini-2.5-flash` via `GEMINI_MODEL` env var (easily swappable).
- Lesson content format: Validated Markdown text rendered safely via `react-markdown` (no raw HTML plugin).
