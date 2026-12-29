import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;
import {
  courseCreateInputSchema,
  normalizeCategories,
} from "@/lib/validation/course";
import {
  AiGenerationError,
  generateCourseWithGemini,
} from "@/lib/ai/gemini";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const rate = checkRateLimit(`course-gen:${user.id}`, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit reached. Please wait ${rate.retryAfterSeconds}s before generating another course.`,
        },
        { status: 429 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = courseCreateInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid course input." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const categories = normalizeCategories(input.categoriesRaw);

    // Ensure profile exists (safety if trigger wasn't run on pre-existing users)
    await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          display_name:
            (typeof user.user_metadata?.display_name === "string" &&
              user.user_metadata.display_name) ||
            user.email?.split("@")[0] ||
            "Learner",
        },
        { onConflict: "id", ignoreDuplicates: true }
      );

    // Create private course in 'generating' state owned by verified user
    const { data: createdCourse, error: insertCourseError } = await supabase
      .from("courses")
      .insert({
        owner_id: user.id,
        title: input.courseName,
        description: input.description || null,
        difficulty: input.difficulty,
        categories,
        requested_chapter_count: input.chapterCount,
        include_video: input.includeVideo,
        visibility: "private",
        status: "generating",
      })
      .select("id")
      .single();

    if (insertCourseError || !createdCourse) {
      return NextResponse.json(
        { error: "Failed to initialize course record." },
        { status: 500 }
      );
    }

    const courseId = createdCourse.id as string;

    try {
      const generated = await generateCourseWithGemini({
        courseName: input.courseName,
        description: input.description,
        chapterCount: input.chapterCount,
        includeVideo: input.includeVideo,
        difficulty: input.difficulty,
        categories,
      });

      // Batch insert chapters and topics in 2 queries for fast serverless execution
      const chapterRows = generated.chapters.map((chapter, cIdx) => ({
        course_id: courseId,
        title: chapter.title,
        summary: chapter.summary,
        position: cIdx + 1,
        estimated_minutes: chapter.estimatedMinutes,
      }));

      const { data: insertedChapters, error: chError } = await supabase
        .from("chapters")
        .insert(chapterRows)
        .select("id, position");

      if (chError || !insertedChapters || insertedChapters.length === 0) {
        throw new Error("Failed to save generated chapters.");
      }

      const chapterIdByPosition = new Map<number, string>(
        insertedChapters.map((ch) => [ch.position as number, ch.id as string])
      );

      const allTopicRows = generated.chapters.flatMap((chapter, cIdx) => {
        const chapterId = chapterIdByPosition.get(cIdx + 1);
        if (!chapterId) {
          throw new Error("Failed to map generated chapter.");
        }
        return chapter.topics.map((topic, tIdx) => ({
          chapter_id: chapterId,
          title: topic.title,
          summary: topic.summary,
          learning_objectives: topic.learningObjectives,
          lesson_content: topic.lessonContent,
          video_suggestion: input.includeVideo
            ? (topic.videoSuggestion ?? null)
            : null,
          position: tIdx + 1,
          estimated_minutes: topic.estimatedMinutes,
        }));
      });

      const { error: tError } = await supabase
        .from("topics")
        .insert(allTopicRows);

      if (tError) {
        throw new Error("Failed to save generated topics.");
      }

      await Promise.all([
        supabase
          .from("courses")
          .update({
            title: generated.title,
            description: generated.summary,
            estimated_minutes: generated.estimatedMinutes,
            status: "ready",
            error_message: null,
          })
          .eq("id", courseId)
          .eq("owner_id", user.id),
        supabase
          .from("enrollments")
          .upsert(
            { user_id: user.id, course_id: courseId },
            { onConflict: "user_id,course_id", ignoreDuplicates: true }
          ),
      ]);

      return NextResponse.json({ courseId }, { status: 201 });
    } catch (genErr) {
      const safeMessage =
        genErr instanceof AiGenerationError
          ? genErr.message
          : "Course generation failed. Please try again.";

      // Remove incomplete draft so failed attempts don't clutter the dashboard
      await supabase
        .from("courses")
        .delete()
        .eq("id", courseId)
        .eq("owner_id", user.id);

      const statusCode =
        genErr instanceof AiGenerationError && genErr.code === "MISSING_API_KEY"
          ? 503
          : 502;

      return NextResponse.json(
        { error: safeMessage },
        { status: statusCode }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
