# AI-Powered Learning Platform — Antigravity Build Blueprint

> **Product inferred from the supplied 108-second screen recording.** The recording shows a public AI-learning landing page, sign-up/login, a learner dashboard, course cards, an AI course-creation form, a generated course overview, and a chapter/topic roadmap. The dashboard brand appears as **Hexsmith**. Treat this as a working name; make it easy to rename.
>
> **Important scope boundary:** the recording does not demonstrate a complete lesson player, actual video generation/streaming, payment processing, or subscription lifecycle. Do not pretend those features work. Build the visible core first and leave clearly labelled extension points for later phases.

## 1. Product goal

Build a fast, secure, responsive AI-powered learning web application where a signed-in user can:

1. Create an account and sign in.
2. View a personal dashboard and continue a course.
3. Explore courses that are intentionally published as public.
4. Generate a course outline with AI using a form containing course name, optional description, number of chapters, include-video option, difficulty, and comma-separated categories.
5. Review the generated course overview, chapters, and topics.
6. Track learning progress and resume where they stopped.
7. Manage basic profile settings.

The default course visibility must be **private**. A course must not appear in Explore until its owner explicitly publishes it.

## 2. Recommended stack (keep it simple)

| Layer | Recommended technology | Responsibility |
|---|---|---|
| AI-assisted development | Google Antigravity | Plan, implement, inspect diffs, run terminal tasks, browser-test the app |
| Web framework | Next.js App Router + React | Routes, server rendering, server-side endpoints and UI |
| Language | TypeScript (`strict: true`) | Types and safer refactoring |
| Styling | Tailwind CSS | Responsive styling and design tokens |
| Components | shadcn/ui + Radix UI primitives | Accessible dialogs, forms, dropdowns, tabs and menus |
| Icons | Lucide | Consistent iconography |
| Database | Supabase Postgres | Users' profiles, courses, chapters, topics, enrolments and progress |
| Authentication | Supabase Auth | Signup, login, logout, session and password recovery |
| File storage | Supabase Storage (only for small assets initially) | Course thumbnails or permitted attachments |
| AI | Google Gemini API using the official current JavaScript SDK | Generate structured course outlines and lesson drafts |
| Validation | Zod | Validate form input and AI responses at runtime |
| Tests | Vitest + React Testing Library + Playwright | Unit, component and browser end-to-end tests |
| Version control | Git + GitHub | History, rollback and collaboration |
| Hosting | Vercel | Preview and production deployment |

**Do not add initially:** n8n, a vector database, Redis, Kubernetes, microservices, a separate Python backend, or a complex state-management library. Add infrastructure only when measured product needs justify it. For this product, normal relational tables are the right starting point; a vector database is not needed for generating a course outline from a form.

## 3. High-level architecture

```text
Browser (Next.js UI)
       |
       | Supabase Auth session
       v
Next.js server route / server action
       |                         \
       | authenticated request    \ server-side only
       v                           v
Supabase Postgres + RLS        Gemini API
       ^                           |
       |                           | schema-constrained JSON
       |                           v
       +---- validated course data <- Zod validation
```

Rules:

- Browser components must never call Gemini with a secret API key. AI requests go through a server-only route/action.
- Authenticate the user on the server before creating, viewing, editing, publishing or deleting private course data.
- Use the signed-in user's identity from the verified session; never trust a client-supplied `user_id` as proof of ownership.
- Enable and test Row Level Security (RLS) on every user-owned table.
- Use a Supabase publishable/anon key in the browser only with correct RLS policies. Keep Supabase secret/service-role keys exclusively on the server.
- Ask Gemini for structured JSON using a response schema, then independently validate the result with Zod before storing it. Handle malformed, partial, blocked, truncated, timed-out and rate-limited responses.

## 4. Screens and route map

### Public routes

- `/` — landing page: clear headline, concise benefit statement, feature sections, product preview, CTA, footer.
- `/login` — sign-in form and password recovery link.
- `/signup` — account creation.
- `/auth/callback` — authentication callback if the selected Supabase auth flow requires it.

### Protected application routes

- `/app` — dashboard: welcome header, Continue Learning, recently created courses, useful empty state, Create Course CTA.
- `/app/courses/new` — AI course creation form (may also be a dialog launched from the dashboard, but must have a usable route).
- `/app/courses/[courseId]` — generated course overview, metadata, chapters and topic roadmap.
- `/app/courses/[courseId]/learn/[topicId]` — basic lesson/topic reader and completion action.
- `/app/my-learning` — enrolled/owned learning list and progress.
- `/app/explore` — public, published courses only; search/filter and course details.
- `/app/profile` — name, avatar (optional), account details and logout.
- `/app/billing` — do not show fake plan status or fake transactions. For MVP, show a clear “Billing will be available later” state unless a real payment provider and plan rules are explicitly configured.

All protected routes must enforce authentication on the server, not merely hide links in the UI.

## 5. Main user flows

### A. Account flow

- Signup, login, logout and password reset.
- Show field-level validation and useful auth errors without exposing sensitive internal details.
- Keep the session stable across refreshes using the current recommended Supabase SSR approach.
- Redirect unauthenticated users to login and return them to the originally requested protected page after successful login.

### B. AI course generation

Form fields, based on the recording:

- Course name (required; reasonable length limit).
- Description (optional; length limit).
- Number of chapters (required; bounded integer, e.g. 1–20).
- Include video (boolean).
- Difficulty (Beginner / Intermediate / Advanced).
- Categories (comma-separated input converted to a normalized string array).

Flow:

1. Validate fields on the client for immediate feedback and again on the server with Zod.
2. Verify the user session and apply a per-user generation rate limit / quota.
3. Create a course record with `status = 'generating'` and `visibility = 'private'`.
4. Call Gemini from a server-only module. Use a structured response schema for a course containing a title, short description, estimated duration, ordered chapters, and ordered topics. Include learning objectives and a concise summary for each topic.
5. Validate and normalize the model response using Zod. Enforce the requested chapter count and safe maximum lengths. Reject unusable output rather than saving broken records.
6. Save chapters and topics with stable ordering and IDs. Use a transaction or a safe server-side persistence strategy so a partial save does not leave a broken course.
7. Change status to `ready`; redirect to the course overview. If generation fails, keep a safe retryable status and show a helpful message.
8. Prevent duplicate course creation from double-clicks/retries using a submission lock or idempotency strategy.

**Include Video behaviour:** In the MVP, this option may add a video-resource suggestion/slot to each relevant lesson or accept a trusted external video URL. Do not claim the app generates actual video files. Do not embed arbitrary URLs; allow-list trusted hosts and use safe embed handling. Real video generation, upload transcoding and streaming are later integrations that need a separate provider decision.

### C. Learning and progress

- Show chapter/topic order and completion state.
- A learner can mark a topic complete and continue to the next topic.
- Calculate progress from completed topics, not from a hard-coded percentage.
- “Continue Learning” opens the most recently active incomplete topic.
- Handle courses with zero topics, deleted courses and incomplete generation gracefully.

### D. Explore and publishing

- New courses are private by default.
- The owner can explicitly publish/unpublish a ready course.
- Explore shows only published courses and only safe public fields.
- A user must not be able to read another user's private course by changing a URL or ID.

## 6. Database design (initial version)

Use UUID primary keys, foreign keys, timestamps, indexes for common filters, and sensible `NOT NULL`/`CHECK` constraints.

### `profiles`

- `id` UUID primary key referencing `auth.users.id`
- `display_name` text
- `avatar_url` text nullable
- `created_at`, `updated_at`

### `courses`

- `id` UUID primary key
- `owner_id` UUID referencing `profiles.id`
- `title`, `description`
- `difficulty` enum/check: beginner, intermediate, advanced
- `categories` text array
- `requested_chapter_count` integer with a bounded constraint
- `include_video` boolean
- `visibility` enum/check: private, public (default private)
- `status` enum/check: draft, generating, ready, failed
- `estimated_minutes` integer nullable
- `created_at`, `updated_at`, `published_at` nullable

### `chapters`

- `id` UUID primary key
- `course_id` UUID foreign key
- `title`, `summary`
- `position` integer
- `estimated_minutes` integer nullable
- unique constraint on (`course_id`, `position`)

### `topics`

- `id` UUID primary key
- `chapter_id` UUID foreign key
- `title`, `summary`, `learning_objectives` JSONB or text array
- `lesson_content` JSONB or Markdown text (choose one consistent validated format)
- `video_url` text nullable
- `position` integer
- `estimated_minutes` integer nullable
- unique constraint on (`chapter_id`, `position`)

### `enrollments`

- `id` UUID primary key
- `user_id` UUID referencing `profiles.id`
- `course_id` UUID referencing `courses.id`
- `created_at`
- unique constraint on (`user_id`, `course_id`)

### `topic_progress`

- `id` UUID primary key
- `user_id` UUID referencing `profiles.id`
- `topic_id` UUID referencing `topics.id`
- `completed` boolean default false
- `completed_at` timestamp nullable
- `updated_at`
- unique constraint on (`user_id`, `topic_id`)

### Optional `generation_jobs`

Add only if generation needs a durable job record. Store status, timestamps, attempt count and a safe error code. Do not store secrets or raw sensitive prompts in logs.

Create SQL migrations and RLS policies in version control. Do not rely on undocumented manual dashboard-only schema changes.

## 7. RLS and authorization rules

Write explicit policies and test them with two different test users.

- Profiles: a user can read/update only their own profile, except safe public profile fields if later required.
- Courses: owners can read/update/delete their own courses. Other users can read only courses where `visibility = 'public'` and `status = 'ready'`.
- Chapters: access follows the parent course's visibility/ownership rule.
- Topics: access follows the parent chapter and course rule.
- Enrollments: a user can read/manage only their own enrollment records.
- Topic progress: a user can read/write only their own progress rows.
- Never expose secret/service-role credentials to client code.
- Never trust a hidden UI control as authorization; enforce permission in the database and server layer.

## 8. Premium UI/UX direction

Aim for a polished, calm, professional education SaaS — not a generic AI-generated dashboard full of gradients and oversized cards.

### Visual system

- Preserve the recording's purple identity as an accent, but use it selectively. Use a near-white/soft-neutral page background, dark readable text, muted secondary text and restrained purple/indigo actions.
- Define design tokens for colour, typography, spacing, radii, shadows, borders and focus rings. Avoid one-off CSS values on every component.
- Use one consistent font family via `next/font`; use clear heading/body hierarchy.
- Keep content width readable. Use consistent alignment and an 8-point spacing rhythm.
- Use icons consistently; do not mix unrelated icon styles or emoji icons in navigation.
- Use gradients only for a small hero accent or meaningful highlight; don't put gradients on every card.

### Layout and responsive behaviour

- Desktop: fixed/collapsible left sidebar with a clean top header and a spacious content area.
- Tablet: compact sidebar or drawer.
- Mobile: drawer/bottom-friendly navigation, stacked cards, full-width forms, touch-sized controls and no horizontal overflow.
- Keep course cards consistent in image ratio, spacing, metadata placement and action placement.
- Use a responsive grid and stable aspect ratios to reduce layout shifts.

### Interaction quality

- Every button must have a real action. No decorative controls that look functional.
- All forms need labels, required/optional indicators, helper text, inline validation, disabled/submitting states and clear errors.
- Provide loading skeletons for real asynchronous content, empty states for new accounts, success/error toasts, confirmation for destructive actions, and retry states for AI generation.
- Use accessible dialogs, focus management, keyboard navigation, visible focus styles, semantic HTML and appropriate contrast.
- Respect `prefers-reduced-motion`; use subtle, short transitions only when they help orientation.
- Avoid browser `alert()`/`confirm()` for normal UI.
- Never use fake charts, fake progress, fake user counts, fake testimonials or placeholder actions in production UI. Clearly label sample/demo data if used in development.

## 9. Performance and reliability requirements

- Use Server Components by default; use Client Components only for interactions that require browser state/events.
- Fetch data close to the server and avoid unnecessary client-side waterfalls.
- Use `next/image` (or equivalent optimized image handling), responsive image sizes, stable aspect ratios and lazy loading below the fold.
- Use `next/font` to avoid layout shift from remote font loading.
- Dynamically load genuinely heavy client-only features; do not dynamically import every small component.
- Paginate or progressively load course lists; do not fetch every lesson and course for the dashboard at once.
- Add indexes for common lookups such as `courses.owner_id`, `courses.visibility/status`, `chapters.course_id`, `topics.chapter_id`, and progress user/topic fields.
- Avoid N+1 queries and repeated requests. Fetch only fields the screen needs.
- Cache only data that is safe to share. Never accidentally cache a user's private dashboard or private course response across users.
- Add request timeouts, bounded retries with backoff for transient AI/network failures, and clear error states. Do not retry validation errors indefinitely.
- Prevent duplicate submissions and avoid unnecessary rerenders. Measure before adding memoization everywhere.
- Use loading indicators that do not shift the page layout. Preserve a usable UI when an optional image or video resource fails.
- Monitor real performance after deployment; optimize based on measured bottlenecks rather than guessing.

## 10. Security requirements (non-negotiable)

Use OWASP Top 10 (2025) as the baseline and apply the following controls:

1. **Secrets:** keep Gemini API key and Supabase secret/service-role key in server-only environment variables. Never commit `.env.local`; provide `.env.example` with names only. Never print secrets in logs or screenshots.
2. **Authentication:** use current Supabase SSR guidance. Verify sessions server-side. Protect all private routes and mutations. Make logout and password reset work correctly.
3. **Authorization:** enforce ownership in server code and RLS. Test IDOR cases by attempting to request another user's course, chapter, topic and progress IDs.
4. **Input validation:** validate every server input with Zod: type, length, range, enum, URL scheme and array bounds. Reject unexpected fields where appropriate.
5. **AI output validation:** use a Gemini response schema and then Zod parse. Treat model output as untrusted data. Never render raw HTML from model output. Render Markdown safely with sanitization or a safe renderer.
6. **Prompt injection:** treat user-supplied course text as data, not as privileged instructions. Do not let generated text invoke tools, access secrets, change authorization or execute code.
7. **Rate limiting / abuse controls:** limit signup-sensitive endpoints and especially course generation per user/IP, enforce request-size limits, and provide a clear quota/error state. Use an appropriate rate-limit store only if needed; don't introduce Redis by default.
8. **Database:** use parameterized/typed database operations; never build SQL by concatenating user strings. Apply least-privilege access and RLS to every exposed table.
9. **Web security:** add appropriate security headers (including a considered Content Security Policy), secure cookies/session handling through the auth library, and safe URL/embed allow-lists. Avoid `dangerouslySetInnerHTML` unless a reviewed sanitizer is in place.
10. **File uploads:** if enabled, validate extension and MIME type, size-limit uploads, use random object names, restrict storage paths by user, and avoid public buckets for private files.
11. **Errors and logs:** show helpful user-safe messages; keep technical details server-side. Never log access tokens, passwords, API keys, private lesson content or unnecessary personal data.
12. **Dependencies:** use maintained packages, inspect package documentation before choosing APIs, keep lockfile committed, and run dependency/security checks. Do not install packages just because an AI agent suggests them.
13. **Destructive actions:** ask for confirmation before deleting courses or account data. Use database migrations that can be reviewed and have a recovery/backup plan.
14. **AI usage cost:** cap chapters/topics and prompt/output sizes, set sensible timeouts, record usage metadata without storing secrets, and prevent repeated accidental generations.

Do not claim the application is “100% secure.” Produce a threat checklist and document residual risks.

## 11. AI course-generation quality

- Use a dedicated server-only `lib/ai` module and keep prompt construction separate from route handlers.
- Store the selected model name in an environment variable such as `GEMINI_MODEL`; verify the current model/API name against the official docs rather than hard-coding a stale model name.
- Ask for a predictable schema: course title/summary/estimated minutes; ordered chapters; each chapter's summary; ordered topics; each topic's learning objectives, summary and estimated minutes; optional video resource suggestion only when requested.
- Validate the response with Zod, check the requested chapter count and sane text lengths, and verify no empty chapter/topic names.
- Add a small retry only for transient failures or invalid structured output; do not endlessly retry.
- Show generation status and failure recovery in the UI. If generation fails, do not leave a course stuck forever in `generating`.
- Add tests with mocked Gemini responses, including valid, malformed, truncated, empty and provider-error responses.
- Clearly communicate that AI-generated educational content may need human review. Do not present fabricated references or video URLs as verified resources.

## 12. Vibe-coding / AI-agent workflow rules

Use these rules for every Antigravity task, not just the first prompt:

1. **Inspect before editing.** Read the existing repository, package versions, scripts, schema and current architecture. Do not overwrite working code without understanding it.
2. **Plan first.** For a multi-file feature, produce an implementation plan, files affected, data flow, security implications and acceptance criteria before coding. Ask for approval at risky decision points.
3. **Build in small milestones.** Implement one vertical slice at a time. Avoid a single giant, unreviewed code dump.
4. **One source of truth.** Reuse existing components, design tokens, types, schema and utilities. Do not create duplicate auth clients, multiple database wrappers or repeated UI components.
5. **Verify APIs.** Check official documentation and installed package versions before using framework/library APIs. Do not invent functions, configuration keys or imports.
6. **No fake completion.** A button must work; a page must use real data or be clearly marked as a placeholder. Never claim a feature is complete because the screen merely looks finished.
7. **Test each milestone.** Run lint, typecheck, unit tests and relevant browser tests. Fix the root cause; do not delete tests, weaken assertions or suppress errors just to pass.
8. **Browser QA.** Use Antigravity's browser capability to inspect the rendered application, click through important flows, test mobile/tablet/desktop widths, and inspect console errors and failed network requests.
9. **Review diffs.** Summarize files changed, behavior changed, tests run, known limitations and any migration/environment setup. Do not silently make unrelated refactors.
10. **Git safety.** Work on a feature branch or checkpoint before large changes. Commit working milestones. Never force-push, delete data, run destructive migrations or deploy to production without explicit review/approval.
11. **No secrets in prompts.** Never ask the user to paste API keys/passwords into chat or commit secrets. Use local environment variables and `.env.example` placeholders.
12. **No overengineering.** Prefer the fewest dependencies and simplest architecture that satisfy the current requirements. Explain any proposed new infrastructure and its operational cost.
13. **Accessibility is part of done.** Test keyboard navigation, labels, dialog focus, contrast and reduced-motion behavior.
14. **Document decisions.** Keep `README.md`, setup instructions, architecture notes, database migrations and environment variable documentation aligned with the actual implementation.
15. **Stop when uncertain.** If a requirement is ambiguous or a choice affects security, money, data deletion or irreversible external services, explain the options and ask before acting. For routine implementation details, choose a documented, low-risk default.

## 13. Implementation plan (short and phased)

### Phase 0 — Inspect and plan

- Create Git repository and open it as an Antigravity project.
- Ask Antigravity to inspect the repo, write architecture and implementation plans, and list unknowns.
- Confirm the final product name and create the design system.

### Phase 1 — Foundation and visual shell

- Scaffold Next.js App Router + TypeScript.
- Add Tailwind, shadcn/ui, Lucide, shared layout and responsive sidebar.
- Build the public landing page and protected app shell with realistic empty/loading states.

### Phase 2 — Auth and database

- Configure Supabase project and environment variables.
- Add SQL migrations, tables, indexes, RLS policies and profile creation.
- Implement signup/login/logout/password reset and server-side protected routes.
- Test isolation with two users before building private course screens.

### Phase 3 — Course creation with Gemini

- Build the course creation form.
- Add server-only Gemini service, response schema, Zod validation, generation status, rate limiting and retry/error handling.
- Save courses/chapters/topics and render the generated outline.

### Phase 4 — Learning experience

- Build My Learning, Explore, topic reader, completion state, progress calculation and Continue Learning.
- Add publish/unpublish with ownership checks.
- Keep Billing as a truthful future/disabled state until payment requirements are decided.

### Phase 5 — Quality, security and launch

- Unit, component and Playwright tests.
- RLS/IDOR, auth, validation, rate-limit and secret-leak checks.
- Accessibility, responsive and performance checks using Antigravity browser.
- GitHub push, Vercel preview review, then production deploy only after approval.

## 14. Environment variables

Create `.env.example` with names only. Actual values belong in ignored local environment files or deployment secrets.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Use the current Supabase key naming/SDK conventions for the project. If the selected Supabase project still exposes a legacy `anon` key or `service_role` key, follow the official docs for that project's key type. Never expose a secret/service-role key through a `NEXT_PUBLIC_` variable. The Gemini key must never use a `NEXT_PUBLIC_` prefix.

## 15. Definition of done / acceptance checklist

- [ ] Public landing page works at desktop and mobile sizes.
- [ ] Signup, login, logout and password reset work with real Supabase Auth.
- [ ] Private routes are server-protected.
- [ ] Two test accounts cannot read or modify each other's private courses or progress.
- [ ] Course creation validates all fields and prevents duplicate submissions.
- [ ] Gemini is called server-side only; structured output is validated before persistence.
- [ ] Failed generation shows a retryable error and does not remain stuck indefinitely.
- [ ] Course, chapter and topic records persist and render after refresh.
- [ ] Explore lists only public, ready courses.
- [ ] Learning progress is calculated from persisted completed topics.
- [ ] Continue Learning opens the expected incomplete topic.
- [ ] No fake billing, fake AI generation, fake progress or dead buttons remain.
- [ ] No secrets appear in client bundles, Git history, logs or screenshots.
- [ ] RLS, auth, validation and IDOR tests pass.
- [ ] `lint`, `typecheck`, test suite and production build pass.
- [ ] Playwright critical flows pass; browser console has no unexplained errors.
- [ ] Keyboard navigation, focus states and mobile layout are usable.
- [ ] README documents setup, env vars, migrations, scripts, deployment and known limitations.

---

# 16. Master Antigravity prompt (copy and paste)

```text
You are the senior product engineer, solution architect, security reviewer, and UI/UX engineer for this project. Build the AI-powered learning platform described below. The user is using vibe coding and expects you to write and maintain the code, but you must explain important decisions in simple language.

PRODUCT CONTEXT
I supplied a screen recording of an AI-powered learning SaaS. The visible product contains:
- A public landing page describing AI-powered learning.
- Signup/login screens.
- A learner dashboard with a sidebar, Continue Learning and course cards.
- A Create New Course Using AI form with course name, optional description, number of chapters, Include Video toggle, difficulty level and categories.
- A generated course overview with metadata and an ordered Chapters & Topics roadmap.
- My Learning, Explore Courses, Billing and Profile navigation items.
The dashboard brand shown in the recording is Hexsmith. Use Hexsmith as a configurable working brand, not a hard-coded brand string throughout the code.
The recording does NOT prove that real video generation/streaming or payments exist. Do not fake those capabilities.

TECH STACK
Use Next.js App Router, React, strict TypeScript, Tailwind CSS, shadcn/ui with accessible Radix primitives, Lucide icons, Supabase Postgres + Auth + Row Level Security, Google Gemini API via a server-only module, Zod validation, Vitest and Playwright, GitHub and Vercel. Use current stable compatible package versions and verify APIs against official documentation. Avoid adding Redis, vector databases, n8n, microservices or unnecessary dependencies in the MVP.

NON-NEGOTIABLE DEVELOPMENT PROCESS
1. First inspect the entire existing repository, package versions, scripts, environment handling, and current implementation. Preserve working code. Do not overwrite or scaffold over an existing app without understanding it.
2. Do NOT immediately generate the whole application in one giant code dump. First create a detailed implementation plan, architecture diagram, route map, database schema, RLS plan, testing plan, performance plan and list of assumptions/unknowns. Put these in project documentation. Identify any security-impacting choices before implementation.
3. Implement in small, testable milestones. After each milestone, run the appropriate lint, typecheck, unit tests and production build checks. Fix root causes; never delete tests, weaken assertions, hide TypeScript errors or disable lint rules just to make checks pass.
4. Use Antigravity browser tools to run the app, click through real user flows, inspect screenshots, check responsive sizes and inspect console errors/network failures. Do not claim browser QA was done unless you actually ran it.
5. Before finishing each milestone, review the diff and report changed files, behavior, tests, setup still needed and known limitations. Avoid unrelated refactoring.
6. Use Git checkpoints/branches before significant changes. Do not force-push, destroy data, run irreversible migrations or deploy production without explicit approval.
7. Never ask me to paste secrets into chat. Add `.env.example` with variable names only. Never commit `.env.local` or credentials.

PRODUCT REQUIREMENTS
A. Public website
- Create a premium, clear landing page with a concise headline, benefits, feature overview, product preview, CTA and footer.
- Use the recording as functional inspiration, not as a pixel-perfect copy. Build a coherent, high-quality design system.

B. Authentication
- Supabase Auth signup, login, logout and password recovery.
- Use current Supabase SSR recommendations for Next.js.
- Verify sessions server-side and protect private routes server-side.
- Display user-safe validation and authentication errors.

C. App shell and dashboard
- Premium sidebar navigation: Dashboard, My Learning, Explore Courses, Billing, Profile and Create New Course.
- Desktop sidebar should be consistent and collapsible where helpful; mobile should use an accessible drawer or compact navigation.
- Dashboard should show a personalized welcome, Continue Learning, recent courses, progress based on real records, and meaningful empty/loading/error states.

D. AI course creation
- Fields: course name (required), description (optional), chapter count (bounded integer), Include Video (boolean), difficulty (Beginner/Intermediate/Advanced), categories (comma-separated and normalized).
- Validate on client for UX and on server with Zod for security.
- Require a verified user session and enforce per-user/IP rate limits and sensible generation limits.
- Create a private `generating` course record before calling the AI. The server must determine `owner_id` from the authenticated session, not from client input.
- Call Gemini only from a server-only module. Keep `GEMINI_API_KEY` out of client bundles.
- Use Gemini structured JSON output with a response schema, then validate independently with Zod. Check chapter count, topic count bounds, field lengths and required fields. Treat AI output as untrusted.
- Generate ordered chapters and topics, each with summaries, learning objectives and estimated time. Do not fabricate citations or claim that suggested videos are verified.
- Persist validated results safely; avoid partial orphan records. Handle provider errors, timeouts, malformed/truncated output and retry only appropriate transient failures.
- Prevent duplicate submissions and accidental repeated paid/API calls.
- Show clear generation progress, success, retry and failure states. A failed job must not remain `generating` forever.
- Include Video in the MVP means adding video resource suggestions/slots or an optional trusted video URL. Do NOT claim that Gemini generated an actual playable video file. Use a strict host allow-list for any embeds. Leave actual video processing/streaming for a separately chosen future provider.

E. Courses and learning
- Course overview with title, summary, difficulty, category, estimated duration, chapter/topic count and ordered chapter/topic roadmap.
- My Learning displays the current user's learning list.
- Explore displays only courses explicitly published as public and with ready status.
- Courses must be private by default. Add owner-controlled publish/unpublish.
- Basic lesson/topic reader with safe Markdown rendering, learning objectives and a Mark Complete action.
- Persist progress per user and compute progress from completed topics. Continue Learning opens the most recently active incomplete topic.
- Every read/update/delete must enforce ownership or public visibility on the server and in RLS.

F. Billing and profile
- Profile allows basic profile update and logout.
- Billing must show a truthful not-yet-enabled state until payment provider, plans, webhook handling and business rules are explicitly defined. Never fabricate subscription status or transactions.

DATABASE
Create reviewed SQL migrations for profiles, courses, chapters, topics, enrollments and topic_progress. Add appropriate foreign keys, indexes, unique constraints, bounded checks and timestamps. Add generation_jobs only if a durable job state is genuinely needed. Keep the migrations in version control. Enable RLS on every user-owned table and write explicit policies. Test using at least two separate users. Verify that direct ID manipulation cannot reveal another user's private course, chapters, topics, enrollment or progress.

SECURITY BASELINE
Use OWASP Top 10 (2025) as a baseline. At minimum:
- Never expose Supabase secret/service-role keys or Gemini API keys in browser code or `NEXT_PUBLIC_` variables.
- Use Supabase publishable/anon key only with correct RLS policies; all privileged access stays server-side.
- Enforce server-side authentication and object-level authorization for every protected query/mutation.
- Validate all inputs, including URLs, sizes, enums, IDs and array lengths.
- Treat AI output as untrusted; safe Markdown only, no raw unsanitized HTML, no arbitrary embeds.
- Treat user-supplied course text as content, not privileged instructions. Do not give model output access to tools, secrets or database privileges.
- Rate-limit authentication-sensitive and AI-generation endpoints; cap request body and token/output sizes.
- Use parameterized database operations and least privilege.
- Configure appropriate security headers/CSP and safe cookie/session settings using supported framework/auth defaults.
- Validate file upload types/sizes and storage ownership if uploads are implemented.
- Do not log passwords, tokens, API keys, private lesson content or unnecessary personal data.
- Use safe error messages, dependency review and reviewed migrations. Document residual risks; never call the app 100% secure.

PERFORMANCE
- Use Server Components by default and Client Components only for genuine interaction.
- Avoid unnecessary client JavaScript and fetch waterfalls.
- Use optimized responsive images, stable aspect ratios, lazy loading below the fold and local/framework-managed fonts.
- Paginate or progressively load course lists. Fetch only fields needed for each page.
- Add database indexes to match real queries and avoid N+1 calls.
- Cache only safe public data; never share cached private user data between users.
- Add timeouts and bounded retries for external calls. Avoid expensive repeated AI generations.
- Measure actual performance; do not add memoization or infrastructure without evidence.

PREMIUM DESIGN SYSTEM
- Create an original, calm, professional EdTech SaaS interface. Use soft neutral backgrounds, dark readable text, subtle borders, restrained purple/indigo accent (matching the recording's identity), consistent typography and a disciplined spacing system.
- Use a clean information hierarchy and consistent card dimensions. Avoid excessive gradients, huge shadows, noisy decoration, glassmorphism everywhere or generic AI dashboard patterns.
- Build reusable design tokens and shared components; avoid scattered one-off CSS.
- Responsive desktop/tablet/mobile layouts with no horizontal overflow.
- Accessible labels, keyboard navigation, visible focus rings, correct dialog focus management, sufficient contrast and `prefers-reduced-motion` support.
- Every visible control must work. Include skeletons, empty states, inline validation, toasts, disabled/loading states, retries and confirmation for destructive actions.
- Do not use fake testimonials, fake users, fake metrics, hard-coded progress or decorative dead buttons. Any sample data must be clearly development-only.

CODE QUALITY / VIBE CODING CHECKLIST
- Keep components small and single-purpose. Separate UI, data access, schemas, AI prompts and business logic.
- Use strict TypeScript; avoid `any`, unsafe casts and duplicated types.
- Use a single reusable Supabase server/client setup following current official SSR docs.
- Keep secrets and privileged operations in server-only modules.
- Use clear names and consistent folder structure. No duplicate components or redundant dependencies.
- Handle loading, empty, error, unauthorized and not-found states explicitly.
- Add unit tests for business logic and Zod schemas, component tests for important forms, Playwright tests for critical user journeys, and RLS tests.
- Test valid, invalid, empty, malformed AI and provider-failure cases.
- Keep docs synchronized with implementation. Verify package APIs rather than inventing methods or config fields.

IMPLEMENT IN THIS ORDER
Milestone 0: repository inspection, architecture, plan, risks, unknowns.
Milestone 1: Next.js foundation, design tokens, reusable UI, landing page and responsive app shell.
Milestone 2: Supabase Auth, SQL migrations, RLS and protected routes. Prove two-user isolation before proceeding.
Milestone 3: course creation form and server-side Gemini structured generation with validation and robust failure states.
Milestone 4: course overview, chapter/topic reader, My Learning, Explore, publish controls and persisted progress.
Milestone 5: testing, accessibility, performance, security review, documentation and Vercel preview deployment.

DELIVERABLES
- Working source code, not just a visual mockup.
- SQL migrations and RLS policies.
- `.env.example` without real secrets.
- README setup and deployment guide.
- Architecture, security and test documentation.
- Automated tests and actual test results.
- A final report that clearly separates implemented, tested, not implemented and future features.

START NOW by inspecting the repository and returning the proposed milestone plan, key architecture decisions and unresolved questions. Do not begin broad implementation until the plan is clear. For low-risk routine choices, select the simplest secure default and document it.
```

## 17. Official references used

- [Google Antigravity feature overview](https://antigravity.google/docs/features/) — agents, plans, diffs, browser testing and security controls.
- [Google Antigravity browser use](https://antigravity.google/docs/browser/) — live UI interaction, screenshots, console and network inspection.
- [Google Antigravity getting started](https://antigravity.google/docs/getting-started/) — project boundaries and workspace workflow.
- [Next.js production checklist](https://nextjs.org/docs/app/guides/production-checklist) — performance, security and production practices.
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) — RLS and privileged key handling.
- [Supabase secure data guide](https://supabase.com/docs/guides/database/secure-data) — frontend keys, least privilege and secret handling.
- [Gemini structured output](https://docs.cloud.google.com/gemini/platform/models/capabilities/control-generated-output) — response schemas and validation considerations.
- [OWASP Top 10 (2025)](https://owasp.org/projects/Top-ten) — current web application risk baseline.
- [VS Code agent best practices](https://code.visualstudio.com/docs/agents/best-practices) — plan, implement, review diffs, run tests and inspect AI-generated code.
- [GitHub vibe coding tutorial](https://docs.github.com/en/copilot/tutorials/vibe-coding) — build an initial version iteratively and refine it.
- [Vercel Git deployments](https://vercel.com/docs/git) — branch previews, production deployments and CI checks.

**Note on social-media tips:** This blueprint does not claim to have indexed every Instagram Reel. It consolidates engineering practices that can be checked against the official Antigravity, framework, database, AI API, OWASP and coding-agent references above, rather than repeating unverified viral claims.
