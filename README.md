# eduAI — AI-Powered Learning Platform

**eduAI** is a full-stack Next.js App Router + Supabase + Google Gemini learning platform where authenticated users can generate structured multi-chapter courses, track real topic completion, and optionally publish courses to Explore.

## Features

- **Public Landing Page (`/`)**: Overview, benefits, and course roadmap preview.
- **Supabase Auth (`/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`)**: Email/password signup, login, password reset, and server-side session verification via `@supabase/ssr`.
- **Protected App (`/app/*`)**:
  - **Dashboard (`/app`)**: Continue Learning card (resumes next incomplete topic) and recent courses.
  - **AI Course Generator (`/app/courses/new`)**: Generates structured chapters, topics, learning objectives, and Markdown lessons via Google Gemini (`@google/genai`) with Zod validation and per-user rate limiting.
  - **Course Overview (`/app/courses/[courseId]`)**: Ordered chapter/topic roadmap, progress bar, owner-controlled Publish/Unpublish & Delete.
  - **Topic Reader (`/app/courses/[courseId]/learn/[topicId]`)**: Safe Markdown rendering, learning objectives, optional video resource suggestions, and Mark Complete.
  - **My Learning (`/app/my-learning`)**: Owned and enrolled courses with real progress.
  - **Explore (`/app/explore`)**: Public, ready courses with search and difficulty filtering.
  - **Profile (`/app/profile`)**: Display name management and sign-out.
  - **Billing (`/app/billing`)**: Truthful placeholder ("Billing will be available later") until payment rules are defined.

## Setup

### 1. Environment Variables

Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local`):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2. Database Migration & RLS

Run [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) in your Supabase SQL Editor (or via `supabase db push` if using Supabase CLI). This creates:
- `profiles`, `courses`, `chapters`, `topics`, `enrollments`, `topic_progress`
- Indexes, `updated_at` triggers, `handle_new_user` profile trigger
- Row Level Security (RLS) policies enforcing private-by-default courses

### 3. Install & Run

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start local dev server
- `npm run build` — Production build
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run `tsc --noEmit`
- `npm test` — Run Vitest unit & component tests
- `npm run test:e2e` — Run Playwright smoke tests

## Known Limitations (MVP)

- **Include Video**: Adds structured video resource suggestions or allow-listed external video links; does not generate, transcode, or host video files.
- **Billing**: Disabled in MVP; no fake subscription state or transactions.
- **Rate Limiting**: Uses in-memory sliding window per user; for multi-instance production scaling, back `src/lib/rate-limit.ts` with a durable store.
