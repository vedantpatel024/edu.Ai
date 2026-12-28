import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Target,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TopicCompleteButton } from "@/components/courses/topic-complete-button";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isAllowedVideoUrl, uuidSchema } from "@/lib/validation/course";
import { formatMinutes } from "@/lib/progress";

interface TopicRow {
  id: string;
  title: string;
  summary: string;
  learning_objectives: string[];
  lesson_content: string;
  video_url: string | null;
  video_suggestion: string | null;
  position: number;
  estimated_minutes: number | null;
}

interface ChapterRow {
  id: string;
  title: string;
  position: number;
  topics: TopicRow[];
}

export default async function TopicReaderPage({
  params,
}: {
  params: Promise<{ courseId: string; topicId: string }>;
}) {
  const { courseId, topicId } = await params;
  if (
    !uuidSchema.safeParse(courseId).success ||
    !uuidSchema.safeParse(topicId).success
  ) {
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
      title,
      chapters (
        id,
        title,
        position,
        topics (
          id,
          title,
          summary,
          learning_objectives,
          lesson_content,
          video_url,
          video_suggestion,
          position,
          estimated_minutes
        )
      )
    `
    )
    .eq("id", courseId)
    .maybeSingle();

  if (!course) {
    notFound();
  }

  const chapters = ((course.chapters ?? []) as unknown as ChapterRow[])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((ch) => ({
      ...ch,
      topics: (ch.topics ?? []).slice().sort((a, b) => a.position - b.position),
    }));

  const flatTopics = chapters.flatMap((ch) =>
    ch.topics.map((t) => ({
      ...t,
      chapterTitle: ch.title,
      chapterPosition: ch.position,
    }))
  );

  const currentIndex = flatTopics.findIndex((t) => t.id === topicId);
  if (currentIndex === -1) {
    notFound();
  }

  const currentTopic = flatTopics[currentIndex];
  const prevTopic = currentIndex > 0 ? flatTopics[currentIndex - 1] : null;
  const nextTopic =
    currentIndex < flatTopics.length - 1 ? flatTopics[currentIndex + 1] : null;

  const { data: progress } = await supabase
    .from("topic_progress")
    .select("completed")
    .eq("user_id", user.id)
    .eq("topic_id", topicId)
    .maybeSingle();

  const isCompleted = Boolean(progress?.completed);
  const nextTopicHref = nextTopic
    ? `/app/courses/${courseId}/learn/${nextTopic.id}`
    : null;

  const safeVideoUrl = isAllowedVideoUrl(currentTopic.video_url)
    ? currentTopic.video_url
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/app/courses/${courseId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {course.title}
        </Link>
        <span className="text-xs text-[var(--text-muted)]">
          Topic {currentIndex + 1} of {flatTopics.length}
        </span>
      </div>

      {/* Topic Header */}
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="default">
              Chapter {currentTopic.chapterPosition}: {currentTopic.chapterTitle}
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatMinutes(currentTopic.estimated_minutes)}
            </span>
          </div>
          <CardTitle className="text-2xl sm:text-3xl">
            {currentTopic.title}
          </CardTitle>
          {currentTopic.summary && (
            <p className="text-sm text-[var(--text-secondary)]">
              {currentTopic.summary}
            </p>
          )}
        </CardHeader>

        {currentTopic.learning_objectives &&
          currentTopic.learning_objectives.length > 0 && (
            <CardContent className="border-t border-[var(--border-subtle)] pt-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Target
                  className="h-4 w-4 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                Learning Objectives
              </h2>
              <ul className="mt-2.5 space-y-1.5">
                {currentTopic.learning_objectives.map((obj, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm text-[var(--text-secondary)]"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
      </Card>

      {/* Optional Video Suggestion / Allow-listed Video Link */}
      {(currentTopic.video_suggestion || safeVideoUrl) && (
        <Card className="border-[var(--accent-soft-border)] bg-[var(--accent-soft)]/30">
          <CardContent className="flex items-start gap-3 py-4">
            <Video
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <div className="space-y-1 text-sm">
              <p className="font-medium text-[var(--text-primary)]">
                Suggested Video Resource
              </p>
              {currentTopic.video_suggestion && (
                <p className="text-[var(--text-secondary)]">
                  {currentTopic.video_suggestion}
                </p>
              )}
              {safeVideoUrl && (
                <a
                  href={safeVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-medium text-[var(--accent-text)] hover:underline"
                >
                  Open external video resource
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lesson Markdown Content (safe rendering, no raw HTML) */}
      <Card>
        <CardContent className="prose prose-slate max-w-none py-6 text-[var(--text-primary)] prose-headings:font-semibold prose-headings:text-[var(--text-primary)] prose-p:leading-relaxed prose-code:rounded prose-code:bg-[var(--bg-subtle)] prose-code:px-1.5 prose-code:py-0.5 prose-pre:bg-slate-900 prose-pre:text-slate-100">
          <ReactMarkdown>{currentTopic.lesson_content}</ReactMarkdown>
        </CardContent>
      </Card>

      {/* Footer Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-[var(--border-subtle)] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          {prevTopic && (
            <Button asChild variant="outline">
              <Link href={`/app/courses/${courseId}/learn/${prevTopic.id}`}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Link>
            </Button>
          )}
          {nextTopic && (
            <Button asChild variant="outline">
              <Link href={`/app/courses/${courseId}/learn/${nextTopic.id}`}>
                Next
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>

        <TopicCompleteButton
          topicId={topicId}
          initialCompleted={isCompleted}
          nextTopicHref={nextTopicHref}
        />
      </div>
    </div>
  );
}
