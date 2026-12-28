"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  DIFFICULTY_OPTIONS,
  courseCreateInputSchema,
  type Difficulty,
} from "@/lib/validation/course";

export function CreateCourseForm() {
  const router = useRouter();
  const { toast } = useToast();

  const [courseName, setCourseName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [chapterCount, setChapterCount] = React.useState("4");
  const [includeVideo, setIncludeVideo] = React.useState(false);
  const [difficulty, setDifficulty] = React.useState<Difficulty>("beginner");
  const [categoriesRaw, setCategoriesRaw] = React.useState("");

  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const submitLockRef = React.useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitLockRef.current) return;

    setFieldErrors({});
    setServerError(null);

    const parsed = courseCreateInputSchema.safeParse({
      courseName,
      description,
      chapterCount,
      includeVideo,
      difficulty,
      categoriesRaw,
    });

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);

    try {
      const res = await fetch("/api/courses/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        courseId?: string;
        error?: string;
      };

      if (!res.ok || !payload.courseId) {
        setServerError(
          payload.error || "Could not generate course. Please try again."
        );
        return;
      }

      toast({
        title: "Course generated",
        description: "Your structured roadmap is ready.",
        variant: "success",
      });

      router.push(`/app/courses/${payload.courseId}`);
      router.refresh();
    } catch {
      setServerError(
        "Network error while generating your course. Please try again."
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Sparkles
            className="h-5 w-5 text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          Create New Course Using AI
        </CardTitle>
        <CardDescription>
          Provide a topic and structure preferences. AI-generated educational
          content should be reviewed before sharing publicly.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-[var(--danger-soft)] p-3.5 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="course-name"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Course name <span className="text-[var(--danger)]">*</span>
            </label>
            <Input
              id="course-name"
              placeholder="e.g., Practical TypeScript for Web Developers"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              disabled={submitting}
              maxLength={120}
              required
            />
            {fieldErrors.courseName && (
              <p className="text-xs text-[var(--danger)]">
                {fieldErrors.courseName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-description"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Description{" "}
              <span className="text-xs font-normal text-[var(--text-muted)]">
                (optional)
              </span>
            </label>
            <Textarea
              id="course-description"
              placeholder="Who is this for and what goals should it cover?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={submitting}
              maxLength={1000}
            />
            {fieldErrors.description && (
              <p className="text-xs text-[var(--danger)]">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="chapter-count"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Number of chapters{" "}
                <span className="text-[var(--danger)]">*</span>
              </label>
              <Input
                id="chapter-count"
                type="number"
                min={1}
                max={20}
                value={chapterCount}
                onChange={(e) => setChapterCount(e.target.value)}
                disabled={submitting}
                required
              />
              <p className="text-xs text-[var(--text-muted)]">
                Choose between 1 and 20 chapters.
              </p>
              {fieldErrors.chapterCount && (
                <p className="text-xs text-[var(--danger)]">
                  {fieldErrors.chapterCount}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="difficulty"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Difficulty <span className="text-[var(--danger)]">*</span>
              </label>
              <select
                id="difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                disabled={submitting}
                className="flex h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] disabled:opacity-50"
              >
                {DIFFICULTY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </option>
                ))}
              </select>
              {fieldErrors.difficulty && (
                <p className="text-xs text-[var(--danger)]">
                  {fieldErrors.difficulty}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="categories"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Categories{" "}
              <span className="text-xs font-normal text-[var(--text-muted)]">
                (comma-separated, optional)
              </span>
            </label>
            <Input
              id="categories"
              placeholder="e.g., Programming, Web Development, TypeScript"
              value={categoriesRaw}
              onChange={(e) => setCategoriesRaw(e.target.value)}
              disabled={submitting}
              maxLength={300}
            />
            {fieldErrors.categoriesRaw && (
              <p className="text-xs text-[var(--danger)]">
                {fieldErrors.categoriesRaw}
              </p>
            )}
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5">
            <input
              id="include-video"
              type="checkbox"
              checked={includeVideo}
              onChange={(e) => setIncludeVideo(e.target.checked)}
              disabled={submitting}
              className="mt-1 h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-primary)]"
            />
            <div>
              <label
                htmlFor="include-video"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Include video resource suggestions
              </label>
              <p className="text-xs text-[var(--text-muted)]">
                Adds recommended video topic slots for each lesson (does not
                generate or host video files).
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Generating Course...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Generate Course
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
