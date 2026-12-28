import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Layers,
  Loader2,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CourseOwnerActions } from "@/components/courses/course-actions";
import { EnrollButton } from "@/components/courses/enroll-button";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation/course";
import {
  calculateProgress,
  findNextIncompleteTopicId,
  formatMinutes,
  type OrderedTopicRef,
} from "@/lib/progress";

interface TopicRow {
  id: string;
  title: string;
  summary: string;
  position: number;
  estimated_minutes: number | null;
  video_suggestion: string | null;
  video_url: string | null;
}

interface ChapterRow {
  id: string;
  title: string;
  summary: string;
  position: number;
  estimated_minutes: number | null;
  topics: TopicRow[];
}

export default async function CourseOverviewPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  if (!uuidSchema.safeParse(courseId).success) {
    notFound();
  }

  const user = await getAuthenticatedUser();
  if (!user) return null;

  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select(
      `
      id,
      owner_id,
      title,
      description,
      difficulty,
      categories,
      include_video,
      visibility,
      status,
      error_message,
      estimated_minutes,
      chapters (
        id,
        title,
        summary,
        position,
        estimated_minutes,
        topics (
          id,
          title,
          summary,
          position,
          estimated_minutes,
          video_suggestion,
          video_url
        )
      )
    `
    )
    .eq("id", courseId)
    .maybeSingle();

  if (!course) {
    notFound();
  }

  const isOwner = course.owner_id === user.id;

  const chapters = ((course.chapters ?? []) as unknown as ChapterRow[])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((ch) => ({
      ...ch,
      topics: (ch.topics ?? []).slice().sort((a, b) => a.position - b.position),
    }));

  const orderedTopics: OrderedTopicRef[] = chapters.flatMap((ch) =>
    ch.topics.map((t) => ({
      id: t.id,
      chapterPosition: ch.position,
      topicPosition: t.position,
    }))
  );

  const topicIds = orderedTopics.map((t) => t.id);

  const [{ data: progressRows }, { data: enrollment }] = await Promise.all([
    topicIds.length > 0
      ? supabase
          .from("topic_progress")
          .select("topic_id")
          .eq("user_id", user.id)
          .eq("completed", true)
          .in("topic_id", topicIds)
      : Promise.resolve({ data: [] }),
    supabase
      .from("enrollments")
      .select("id")
      .eq("user_id", user.id)
      .eq("course_id", courseId)
      .maybeSingle(),
  ]);

  const completedSet = new Set(
    (progressRows ?? []).map((r) => r.topic_id as string)
  );
  const progress = calculateProgress(topicIds.length, completedSet, topicIds);
  const nextTopicId = findNextIncompleteTopicId(orderedTopics, completedSet);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/app/my-learning"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Learning
        </Link>
      </div>

      {/* Course Header Card */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default" className="capitalize">
                {course.difficulty}
              </Badge>
              <Badge
                variant={
                  course.visibility === "public" ? "success" : "secondary"
                }
                className="capitalize"
              >
                {course.visibility}
              </Badge>
              {course.status !== "ready" && (
                <Badge
                  variant={
                    course.status === "failed" ? "destructive" : "warning"
                  }
                  className="capitalize"
                >
                  {course.status}
                </Badge>
              )}
              {(course.categories ?? []).map((cat: string) => (
                <Badge key={cat} variant="secondary">
                  {cat}
                </Badge>
              ))}
            </div>

            {isOwner && (
              <CourseOwnerActions
                courseId={course.id}
                initialVisibility={course.visibility as "private" | "public"}
                canPublish={course.status === "ready"}
              />
            )}
          </div>

          <div>
            <CardTitle className="text-2xl sm:text-3xl">
              {course.title}
            </CardTitle>
            {course.description && (
              <CardDescription className="mt-2 text-base text-[var(--text-secondary)]">
                {course.description}
              </CardDescription>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-4 w-4" aria-hidden="true" />
              {chapters.length} chapters · {topicIds.length} topics
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {formatMinutes(course.estimated_minutes)}
            </span>
            {course.include_video && (
              <span className="inline-flex items-center gap-1.5">
                <Video className="h-4 w-4" aria-hidden="true" />
                Video suggestions included
              </span>
            )}
          </div>
        </CardHeader>

        {course.status === "ready" && (
          <CardContent className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[var(--text-primary)]">
                  Course Progress
                </span>
                <span className="text-[var(--text-secondary)]">
                  {progress.completedCount}/{progress.totalCount} topics (
                  {progress.percentage}%)
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
                role="progressbar"
                aria-valuenow={progress.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {nextTopicId && (
                <Button asChild>
                  <Link href={`/app/courses/${course.id}/learn/${nextTopicId}`}>
                    {progress.completedCount > 0
                      ? "Continue Learning"
                      : "Start Learning"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              {!isOwner && !enrollment && <EnrollButton courseId={course.id} />}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Non-ready status states */}
      {course.status === "generating" && (
        <Card className="border-amber-200 bg-[var(--warning-soft)]">
          <CardContent className="flex items-center gap-3 py-5 text-sm text-amber-900">
            <Loader2 className="h-5 w-5 animate-spin shrink-0" />
            <span>
              This course is currently generating. Refresh in a few moments.
            </span>
          </CardContent>
        </Card>
      )}

      {course.status === "failed" && (
        <Card className="border-red-200 bg-[var(--danger-soft)]">
          <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>
                {course.error_message ||
                  "Course generation failed. Please create a new course to try again."}
              </span>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/app/courses/new">Try Again</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Chapters & Topics Roadmap */}
      {course.status === "ready" && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Chapters &amp; Topics Roadmap
          </h2>

          {chapters.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-[var(--text-muted)]">
                No chapters were found for this course.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {chapters.map((chapter) => (
                <Card key={chapter.id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                        Chapter {chapter.position}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        {formatMinutes(chapter.estimated_minutes)}
                      </span>
                    </div>
                    <CardTitle className="text-lg">{chapter.title}</CardTitle>
                    {chapter.summary && (
                      <CardDescription>{chapter.summary}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {chapter.topics.map((topic) => {
                      const isDone = completedSet.has(topic.id);
                      return (
                        <Link
                          key={topic.id}
                          href={`/app/courses/${course.id}/learn/${topic.id}`}
                          className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 transition-colors hover:border-[var(--accent-soft-border)] hover:bg-[var(--accent-soft)]/40"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            {isDone ? (
                              <CheckCircle2
                                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--success)]"
                                aria-label="Completed"
                              />
                            ) : (
                              <Circle
                                className="mt-0.5 h-5 w-5 shrink-0 text-slate-300"
                                aria-label="Not completed"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--text-primary)]">
                                {chapter.position}.{topic.position} {topic.title}
                              </p>
                              <p className="line-clamp-1 text-xs text-[var(--text-muted)]">
                                {topic.summary}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 text-xs text-[var(--text-muted)]">
                            {formatMinutes(topic.estimated_minutes)}
                          </span>
                        </Link>
                      );
                    })}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
