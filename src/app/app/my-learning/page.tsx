import Link from "next/link";
import { BookOpen, Clock, Layers, PlusCircle } from "lucide-react";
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
import { calculateProgress, formatMinutes } from "@/lib/progress";

interface CourseItem {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  difficulty: string;
  status: string;
  visibility: string;
  estimated_minutes: number | null;
  chapters: { id: string; topics: { id: string }[] }[];
}

export default async function MyLearningPage() {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  const supabase = await createClient();

  const [{ data: ownedCourses }, { data: enrolledRows }, { data: progressRows }] =
    await Promise.all([
      supabase
        .from("courses")
        .select(
          `
          id,
          owner_id,
          title,
          description,
          difficulty,
          status,
          visibility,
          estimated_minutes,
          chapters (
            id,
            topics ( id )
          )
        `
        )
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("enrollments")
        .select(
          `
          course:courses (
            id,
            owner_id,
            title,
            description,
            difficulty,
            status,
            visibility,
            estimated_minutes,
            chapters (
              id,
              topics ( id )
            )
          )
        `
        )
        .eq("user_id", user.id),
      supabase
        .from("topic_progress")
        .select("topic_id")
        .eq("user_id", user.id)
        .eq("completed", true),
    ]);

  const completedSet = new Set(
    (progressRows ?? []).map((r) => r.topic_id as string)
  );

  const courseMap = new Map<string, CourseItem>();
  for (const c of (ownedCourses ?? []) as unknown as CourseItem[]) {
    courseMap.set(c.id, c);
  }
  for (const row of enrolledRows ?? []) {
    const c = (row as unknown as { course: CourseItem | null }).course;
    if (c && !courseMap.has(c.id)) {
      courseMap.set(c.id, c);
    }
  }

  const courses = Array.from(courseMap.values());

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            My Learning
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Courses you created or enrolled in.
          </p>
        </div>
        <Button asChild>
          <Link href="/app/courses/new">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Create New Course
          </Link>
        </Button>
      </div>

      {courses.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen
              className="h-10 w-10 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <h2 className="mt-4 text-base font-semibold">
              Your learning list is empty
            </h2>
            <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
              Create an AI-structured course or browse Explore to enroll in
              public courses.
            </p>
            <div className="mt-5 flex gap-3">
              <Button asChild>
                <Link href="/app/courses/new">Create Course</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/app/explore">Explore</Link>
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
              completedSet,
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
                        course.visibility === "public" ? "success" : "secondary"
                      }
                      className="capitalize"
                    >
                      {course.visibility}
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
                        <span>
                          {prog.completedCount}/{prog.totalCount} topics
                        </span>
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
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={`/app/courses/${course.id}`}>Open Course</Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
