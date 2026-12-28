# Security & Threat Checklist (OWASP Top 10 2025 Baseline)

## Implemented Controls

| Risk Area | Control Implemented |
|---|---|
| Broken Access Control (IDOR) | Server-side `supabase.auth.getUser()` on all `/app/*` and `/api/*` routes; `owner_id` derived from verified session; Postgres RLS enabled on all 6 tables (`profiles`, `courses`, `chapters`, `topics`, `enrollments`, `topic_progress`). |
| Cryptographic / Secret Exposure | `GEMINI_API_KEY` and `SUPABASE_SECRET_KEY` never prefixed with `NEXT_PUBLIC_`; `src/lib/ai/gemini.ts` blocks browser import; `.env.local` gitignored. |
| Injection & XSS | Parameterized Supabase queries; Zod validation on all API inputs and AI outputs; `react-markdown` renders Markdown without raw HTML (`dangerouslySetInnerHTML` avoided); strict HTTPS allow-list for video URLs. |
| Prompt Injection | User-supplied course fields are delimited inside `<course_request>` data tags; AI output is constrained by `responseSchema` + Zod and has no tool/DB/secret access. |
| Abuse & Cost Control | Per-user sliding-window rate limit on `/api/courses/generate` (5 requests / 10 min); chapter count capped at 1–20; 45s timeout and max 1 retry on Gemini calls; duplicate-submit lock in UI. |
| Security Misconfiguration | `next.config.ts` sets `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`. |

## Two-User RLS Verification Checklist

Once connected to a Supabase project with `0001_initial_schema.sql` applied:
1. Create User A and User B via `/signup`.
2. As User A, create a private course (`visibility = 'private'`).
3. As User B, navigate directly to `/app/courses/<UserA_CourseId>` — must return `404` (RLS blocks read) and `PATCH/DELETE /api/courses/<UserA_CourseId>` must return `403/404`.
4. As User A, publish the course (`visibility = 'public'`); verify User B can now view it in `/app/explore` and enroll, while User B's `topic_progress` remains isolated from User A.

## Residual Risks

- In-memory rate limiting resets on serverless cold starts and is per-instance.
- CSP currently allows `'unsafe-inline'` / `'unsafe-eval'` for Next.js compatibility; tighten with nonces before high-compliance production launch.
- No application is "100% secure"; review dependencies (`npm audit`) and Supabase Auth settings (email confirmation, password strength) before production launch.
