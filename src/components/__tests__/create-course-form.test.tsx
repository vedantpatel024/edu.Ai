import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CreateCourseForm } from "@/components/courses/create-course-form";
import { ToastProvider } from "@/components/ui/toast";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

describe("CreateCourseForm", () => {
  it("shows validation error when submitted with short course name", () => {
    render(
      <ToastProvider>
        <CreateCourseForm />
      </ToastProvider>
    );

    const submitBtn = screen.getByRole("button", { name: /generate course/i });
    fireEvent.click(submitBtn);

    expect(
      screen.getByText(/course name must be at least 3 characters/i)
    ).toBeInTheDocument();
  });
});
