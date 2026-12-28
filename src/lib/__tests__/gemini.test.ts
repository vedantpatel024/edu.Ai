// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn();

vi.mock("@google/genai", () => {
  return {
    GoogleGenAI: vi.fn().mockImplementation(() => ({
      models: {
        generateContent: generateContentMock,
      },
    })),
    Type: {
      OBJECT: "OBJECT",
      STRING: "STRING",
      INTEGER: "INTEGER",
      ARRAY: "ARRAY",
    },
    ThinkingLevel: {
      MINIMAL: "MINIMAL",
    },
  };
});

import {
  AiGenerationError,
  generateCourseWithGemini,
} from "@/lib/ai/gemini";

const sampleParams = {
  courseName: "Intro to Testing",
  description: "Learn automated testing",
  chapterCount: 1,
  includeVideo: false,
  difficulty: "beginner" as const,
  categories: ["Testing"],
};

describe("generateCourseWithGemini", () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    generateContentMock.mockReset();
    process.env.GEMINI_API_KEY = originalKey;
  });

  it("throws MISSING_API_KEY when GEMINI_API_KEY is absent", async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(generateCourseWithGemini(sampleParams)).rejects.toMatchObject({
      name: "AiGenerationError",
      code: "MISSING_API_KEY",
    });
  });

  it("parses and validates a valid structured Gemini response", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        title: "Intro to Testing",
        summary: "A practical introduction to software testing.",
        estimatedMinutes: 30,
        chapters: [
          {
            title: "Testing Basics",
            summary: "Core concepts of unit and integration tests.",
            estimatedMinutes: 30,
            topics: [
              {
                title: "Why Tests Matter",
                summary: "Understand regression prevention.",
                learningObjectives: ["Identify test types"],
                lessonContent:
                  "## Why Tests Matter\n\nAutomated tests catch regressions early and document expected behavior.",
                estimatedMinutes: 15,
                videoSuggestion: null,
              },
            ],
          },
        ],
      }),
    });

    const result = await generateCourseWithGemini(sampleParams);
    expect(result.title).toBe("Intro to Testing");
    expect(result.chapters).toHaveLength(1);
    expect(result.chapters[0].topics).toHaveLength(1);
  });

  it("rejects malformed JSON from the model", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateContentMock.mockResolvedValue({ text: "{not-valid-json" });

    await expect(generateCourseWithGemini(sampleParams)).rejects.toBeInstanceOf(
      AiGenerationError
    );
  });

  it("rejects empty model response", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateContentMock.mockResolvedValue({ text: "" });

    await expect(generateCourseWithGemini(sampleParams)).rejects.toMatchObject({
      code: "INVALID_OUTPUT",
    });
  });

  it("handles provider errors safely", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateContentMock.mockRejectedValue(new Error("503 Service Unavailable"));

    await expect(generateCourseWithGemini(sampleParams)).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
    });
  });
});
