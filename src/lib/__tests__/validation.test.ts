import { describe, expect, it } from "vitest";
import {
  courseCreateInputSchema,
  isAllowedVideoUrl,
  normalizeCategories,
} from "@/lib/validation/course";
import {
  calculateProgress,
  findNextIncompleteTopicId,
  formatMinutes,
} from "@/lib/progress";
import { checkRateLimit } from "@/lib/rate-limit";

describe("course validation", () => {
  it("normalizes comma-separated categories and deduplicates", () => {
    expect(
      normalizeCategories(" TypeScript, Next.js, TypeScript, , React ")
    ).toEqual(["TypeScript", "Next.js", "React"]);
  });

  it("accepts valid course creation input", () => {
    const res = courseCreateInputSchema.safeParse({
      courseName: "Modern Web Security",
      description: "OWASP Top 10 fundamentals",
      chapterCount: 5,
      includeVideo: true,
      difficulty: "intermediate",
      categoriesRaw: "Security, Web",
    });
    expect(res.success).toBe(true);
  });

  it("rejects out-of-range chapter counts and short titles", () => {
    const res = courseCreateInputSchema.safeParse({
      courseName: "AI",
      chapterCount: 25,
      includeVideo: false,
      difficulty: "beginner",
    });
    expect(res.success).toBe(false);
  });

  it("allow-lists only trusted https video hosts", () => {
    expect(isAllowedVideoUrl("https://www.youtube.com/watch?v=abc")).toBe(true);
    expect(isAllowedVideoUrl("https://youtu.be/abc")).toBe(true);
    expect(isAllowedVideoUrl("http://www.youtube.com/watch?v=abc")).toBe(false);
    expect(isAllowedVideoUrl("https://evil.example.com/embed.html")).toBe(
      false
    );
    expect(isAllowedVideoUrl("javascript:alert(1)")).toBe(false);
  });
});

describe("progress helpers", () => {
  it("computes completion percentage accurately", () => {
    const completed = new Set(["t1", "t3"]);
    const result = calculateProgress(4, completed, ["t1", "t2", "t3", "t4"]);
    expect(result).toEqual({ completedCount: 2, totalCount: 4, percentage: 50 });
  });

  it("returns 0% safely for empty courses", () => {
    expect(calculateProgress(0, new Set(), [])).toEqual({
      completedCount: 0,
      totalCount: 0,
      percentage: 0,
    });
  });

  it("finds the next incomplete topic in chapter/topic order", () => {
    const nextId = findNextIncompleteTopicId(
      [
        { id: "t3", chapterPosition: 2, topicPosition: 1 },
        { id: "t1", chapterPosition: 1, topicPosition: 1 },
        { id: "t2", chapterPosition: 1, topicPosition: 2 },
      ],
      new Set(["t1"])
    );
    expect(nextId).toBe("t2");
  });

  it("formats minutes cleanly", () => {
    expect(formatMinutes(45)).toBe("45 min");
    expect(formatMinutes(90)).toBe("1h 30m");
    expect(formatMinutes(null)).toBe("Self-paced");
  });
});

describe("rate limiter", () => {
  it("blocks requests exceeding maxRequests within window", () => {
    const key = `test-user-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
