import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Layers,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import {
  calculateProgress,
  findNextIncompleteTopicId,
  formatMinutes,
  type OrderedTopicRef,
} from "@/lib/progress";

interface TopicRow {
  id: string;
  position: number;
}

interface ChapterRow {
  id: string;
  position: number;
  topics: TopicRow[];
}

interface CourseWithStructure {
  id: string;
  title: string;
  description: string | null;
  difficulty: string;
  categories: string[];
  status: string;
  visibility: string;
  estimated_minutes: number | null;
  created_at: string;
  chapters: ChapterRow[];
}

export default async function DashboardPage() {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  const supabase = await createClient();

  const [{ data: coursesData }, { data: progressData }] = await Promise.all([
    supabase
      .from("courses")
      .select(
        `
        id,
        title,
        description,
        difficulty,
        categories,
        status,
        visibility,
        estimated_minutes,
        created_at,
        chapters (
          id,
          position,
          topics (
            id,
            position
          )
        )
      `
      )
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("topic_progress")
      .select("topic_id")
      .eq("user_id", user.id)
      .eq("completed", true),
  ]);

  const courses = (coursesData ?? []) as unknown as CourseWithStructure[];
  const completedTopicIds = new Set(
    (progressData ?? []).map((row) => row.topic_id as string)
  );

  const readyCourses = courses.filter((c) => c.status === "ready");
  const continueCourse = readyCourses[0] ?? null;

  let continueHref: string | null = null;
  let continueProgress = { completedCount: 0, totalCount: 0, percentage: 0 };

  if (continueCourse) {
    const orderedTopics: OrderedTopicRef[] = [];
    for (const ch of continueCourse.chapters ?? []) {
      for (const t of ch.topics ?? []) {
        orderedTopics.push({
          id: t.id,
          chapterPosition: ch.position,
          topicPosition: t.position,
        });
      }
    }
    const topicIds = orderedTopics.map((t) => t.id);
    continueProgress = calculateProgress(
      topicIds.length,
      completedTopicIds,
      topicIds
    );
    const nextTopicId = findNextIncompleteTopicId(
      orderedTopics,
      completedTopicIds
    );
    continueHref = nextTopicId
      ? `/app/courses/${continueCourse.id}/learn/${nextTopicId}`
      : `/app/courses/${continueCourse.id}`;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Pick up where you left off or generate a new structured course.
          </p>
        </div>
        <Button asChild>
          <Link href="/app/courses/new">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Create New Course
          </Link>
        </Button>
      </div>

      {/* Continue Learning */}
      {continueCourse && continueHref && (
        <Card className="border-[var(--accent-soft-border)] bg-[var(--bg-surface)]">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="default">Continue Learning</Badge>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {continueProgress.completedCount} of{" "}
                {continueProgress.totalCount} topics completed (
                {continueProgress.percentage}%)
              </span>
            </div>
            <CardTitle className="mt-2 text-xl">
              {continueCourse.title}
            </CardTitle>
            {continueCourse.description && (
              <CardDescription className="line-clamp-2">
                {continueCourse.description}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
              role="progressbar"
              aria-valuenow={continueProgress.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course completion progress"
            >
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                style={{ width: `${continueProgress.percentage}%` }}
              />
            </div>
          </CardContent>
          <CardFooter className="gap-3">
            <Button asChild>
              <Link href={continueHref}>
                Resume Lesson
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/app/courses/${continueCourse.id}`}>
                View Roadmap
              </Link>
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Recent Courses */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Your Recent Courses
          </h2>
          {courses.length > 0 && (
            <Link
              href="/app/my-learning"
              className="text-sm font-medium text-[var(--accent-text)] hover:underline"
            >
              View all
            </Link>
          )}
        </div>

        {courses.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
                No courses yet
              </h3>
              <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
                Generate your first AI-structured course in seconds, or explore
                public courses shared by other learners.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button asChild>
                  <Link href="/app/courses/new">
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    Create New Course
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/app/explore">Explore Courses</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => {
              const topicIds = (course.chapters ?? []).flatMap((ch) =>
                (ch.topics ?? []).map((t) => t.id)
              );
              const prog = calculateProgress(
                topicIds.length,
                completedTopicIds,
                topicIds
              );

              return (
                <Card key={course.id} className="flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md">
                  <CardHeader className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="secondary" className="capitalize">
                        {course.difficulty}
                      </Badge>
                      <Badge
                        variant={
                          course.status === "ready"
                            ? "success"
                            : course.status === "failed"
                              ? "destructive"
                              : "warning"
                        }
                        className="capitalize"
                      >
                        {course.status}
                      </Badge>
                    </div>
                    <CardTitle className="line-clamp-2 text-base">
                      {course.title}
                    </CardTitle>
                    {course.description && (
                      <CardDescription className="line-clamp-2 text-xs">
                        {course.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs text-[var(--text-muted)]">
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                        {course.chapters?.length ?? 0} chapters
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatMinutes(course.estimated_minutes)}
                      </span>
                    </div>
                    {course.status === "ready" && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span>Progress</span>
                          <span>{prog.percentage}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className="h-full rounded-full bg-[var(--accent-primary)]"
                            style={{ width: `${prog.percentage}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter>
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="w-full"
                    >
                      <Link href={`/app/courses/${course.id}`}>
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        Open Course
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
