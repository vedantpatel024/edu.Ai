import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BRAND_CONFIG } from "@/lib/config/brand";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export default async function LandingPage() {
  const user = await getAuthenticatedUser();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" />
          <nav className="flex items-center gap-3">
            {user ? (
              <Button asChild>
                <Link href="/app">
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost">
                  <Link href="/login">Log in</Link>
                </Button>
                <Button asChild>
                  <Link href="/signup">Get started</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <Badge variant="default" className="gap-1.5 px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Structured AI Curriculum Builder
              </Badge>
              <h1 className="text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
                Turn any topic into a structured learning roadmap.
              </h1>
              <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                {BRAND_CONFIG.name} generates organized, chapter-by-chapter courses
                tailored to your difficulty level, tracks your real topic
                completion, and lets you publish courses when you are ready.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg">
                  <Link href={user ? "/app/courses/new" : "/signup"}>
                    {user ? "Create a Course" : "Start Learning Free"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href={user ? "/app/explore" : "/login"}>
                    {user ? "Explore Courses" : "Sign in"}
                  </Link>
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  Private by default
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  Chapter &amp; topic roadmaps
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  Real progress tracking
                </span>
              </div>
            </div>

            {/* Product Preview Card */}
            <div className="lg:col-span-6">
              <Card className="overflow-hidden border-[var(--border-strong)] shadow-sm">
                <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-5 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  </div>
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    Course Roadmap Preview
                  </span>
                </div>
                <CardContent className="p-6 space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="default">Intermediate</Badge>
                        <Badge variant="secondary">4 Chapters</Badge>
                      </div>
                      <h2 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
                        Applied TypeScript &amp; Next.js Architecture
                      </h2>
                      <p className="mt-1 text-sm text-[var(--text-secondary)]">
                        Sample curriculum layout generated from course title,
                        difficulty, and chapter count.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        ch: "Chapter 1",
                        title: "App Router & Server Components",
                        topics: "3 topics · 35 min",
                        done: true,
                      },
                      {
                        ch: "Chapter 2",
                        title: "Type-Safe Validation with Zod",
                        topics: "3 topics · 40 min",
                        done: false,
                      },
                      {
                        ch: "Chapter 3",
                        title: "Row Level Security & Auth Flows",
                        topics: "4 topics · 50 min",
                        done: false,
                      },
                    ].map((row) => (
                      <div
                        key={row.ch}
                        className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[var(--accent-text)]">
                            {row.ch}
                          </p>
                          <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                            {row.title}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {row.topics}
                          </p>
                        </div>
                        <CheckCircle2
                          className={
                            row.done
                              ? "h-5 w-5 shrink-0 text-[var(--success)]"
                              : "h-5 w-5 shrink-0 text-slate-300"
                          }
                          aria-hidden="true"
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                Everything you need to go from idea to structured study
              </h2>
              <p className="mt-2 text-[var(--text-secondary)]">
                Designed for focused learning without cluttered dashboards or
                vanity metrics.
              </p>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardContent className="pt-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    <Layers className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold">
                    Custom Chapter Roadmaps
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Specify your course name, chapter count, difficulty, and
                    categories to generate a clean, ordered syllabus.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold">
                    Topic Reader &amp; Progress
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Read concise lessons with learning objectives, mark topics
                    complete, and resume with Continue Learning.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold">
                    Private by Default, Public by Choice
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Every generated course starts private under Row Level
                    Security. Publish to{" "}
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                      <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                      Explore
                    </span>{" "}
                    only when you choose.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-page)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-[var(--text-muted)] sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo href="/" />
          <p>
            {BRAND_CONFIG.name} — AI-assisted learning platform. AI-generated
            lessons should be reviewed for accuracy.
          </p>
        </div>
      </footer>
    </div>
  );
}
