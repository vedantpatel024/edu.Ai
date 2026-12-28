import Link from "next/link";
import { Compass, Clock, Layers, Search } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/server";
import { formatMinutes } from "@/lib/progress";

interface PublicCourse {
  id: string;
  title: string;
  description: string | null;
  difficulty: string;
  categories: string[];
  estimated_minutes: number | null;
  chapters: { id: string }[];
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; difficulty?: string }>;
}) {
  const { q = "", difficulty = "" } = await searchParams;
  const queryText = q.trim();
  const validDifficulty =
    difficulty === "beginner" ||
    difficulty === "intermediate" ||
    difficulty === "advanced"
      ? difficulty
      : "";

  const supabase = await createClient();

  let dbQuery = supabase
    .from("courses")
    .select(
      `
      id,
      title,
      description,
      difficulty,
      categories,
      estimated_minutes,
      chapters ( id )
    `
    )
    .eq("visibility", "public")
    .eq("status", "ready")
    .order("published_at", { ascending: false })
    .limit(24);

  if (validDifficulty) {
    dbQuery = dbQuery.eq("difficulty", validDifficulty);
  }
  if (queryText) {
    dbQuery = dbQuery.ilike("title", `%${queryText}%`);
  }

  const { data } = await dbQuery;
  const courses = (data ?? []) as unknown as PublicCourse[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Explore Courses
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Browse public courses intentionally published by creators.
        </p>
      </div>

      {/* Filter bar */}
      <form
        method="GET"
        action="/app/explore"
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <Input
            name="q"
            defaultValue={queryText}
            placeholder="Search public courses by title..."
            className="pl-9"
            aria-label="Search public courses"
          />
        </div>
        <select
          name="difficulty"
          defaultValue={validDifficulty}
          aria-label="Filter by difficulty"
          className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
        >
          <option value="">All difficulties</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
      </form>

      {courses.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Compass
              className="h-10 w-10 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <h2 className="mt-4 text-base font-semibold">
              No public courses found
            </h2>
            <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
              {queryText || validDifficulty
                ? "Try clearing your search or difficulty filter."
                : "Courses are private by default until their creator publishes them."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Card key={course.id} className="flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="default" className="capitalize">
                    {course.difficulty}
                  </Badge>
                  {(course.categories ?? []).slice(0, 2).map((cat) => (
                    <Badge key={cat} variant="secondary">
                      {cat}
                    </Badge>
                  ))}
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
              <CardContent className="flex items-center gap-4 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  {course.chapters?.length ?? 0} chapters
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatMinutes(course.estimated_minutes)}
                </span>
              </CardContent>
              <CardFooter>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href={`/app/courses/${course.id}`}>View Course</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
