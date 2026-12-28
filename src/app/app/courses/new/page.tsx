import { CreateCourseForm } from "@/components/courses/create-course-form";

export default function NewCoursePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          New AI Course
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Courses are created private by default so you can review them before
          publishing.
        </p>
      </div>
      <CreateCourseForm />
    </div>
  );
}
