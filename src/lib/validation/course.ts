import { z } from "zod";

export const DIFFICULTY_OPTIONS = [
  "beginner",
  "intermediate",
  "advanced",
] as const;

export type Difficulty = (typeof DIFFICULTY_OPTIONS)[number];

export function normalizeCategories(raw: string): string[] {
  const parts = raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= 40);

  return Array.from(new Set(parts)).slice(0, 8);
}

export const courseCreateInputSchema = z.object({
  courseName: z
    .string()
    .trim()
    .min(3, "Course name must be at least 3 characters.")
    .max(120, "Course name must be 120 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be 1000 characters or fewer.")
    .optional()
    .default(""),
  chapterCount: z.coerce
    .number()
    .int("Number of chapters must be a whole number.")
    .min(1, "Choose at least 1 chapter.")
    .max(20, "Maximum 20 chapters allowed."),
  includeVideo: z.boolean().default(false),
  difficulty: z.enum(DIFFICULTY_OPTIONS, {
    errorMap: () => ({ message: "Select Beginner, Intermediate, or Advanced." }),
  }),
  categoriesRaw: z
    .string()
    .trim()
    .max(300, "Categories input is too long.")
    .optional()
    .default(""),
});

export type CourseCreateInput = z.infer<typeof courseCreateInputSchema>;

export const aiTopicSchema = z.object({
  title: z.string().trim().min(2).max(180),
  summary: z.string().trim().min(10).max(600),
  learningObjectives: z.array(z.string().trim().min(3).max(200)).min(1).max(6),
  lessonContent: z.string().trim().min(40).max(8000),
  estimatedMinutes: z.number().int().min(3).max(180),
  videoSuggestion: z.string().trim().max(300).nullable().optional(),
});

export const aiChapterSchema = z.object({
  title: z.string().trim().min(2).max(180),
  summary: z.string().trim().min(10).max(600),
  estimatedMinutes: z.number().int().min(5).max(600),
  topics: z.array(aiTopicSchema).min(1).max(8),
});

export const aiCourseOutputSchema = z.object({
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(10).max(1200),
  estimatedMinutes: z.number().int().min(5).max(12000),
  chapters: z.array(aiChapterSchema).min(1).max(20),
});

export type AiCourseOutput = z.infer<typeof aiCourseOutputSchema>;

const ALLOWED_VIDEO_HOSTS = new Set([
  "www.youtube.com",
  "youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "vimeo.com",
  "player.vimeo.com",
]);

export function isAllowedVideoUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" && ALLOWED_VIDEO_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export const uuidSchema = z.string().uuid("Invalid identifier.");
