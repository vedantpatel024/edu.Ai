"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BookmarkPlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function EnrollButton({ courseId }: { courseId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [enrolling, setEnrolling] = React.useState(false);

  async function handleEnroll() {
    setEnrolling(true);
    try {
      const res = await fetch(`/api/courses/${courseId}/enroll`, {
        method: "POST",
      });
      if (!res.ok) {
        toast({
          title: "Enrollment failed",
          description: "Unable to enroll in this course.",
          variant: "error",
        });
        return;
      }
      toast({
        title: "Enrolled",
        description: "Added to My Learning.",
        variant: "success",
      });
      router.refresh();
    } catch {
      toast({
        title: "Network error",
        description: "Please try again.",
        variant: "error",
      });
    } finally {
      setEnrolling(false);
    }
  }

  return (
    <Button type="button" variant="outline" onClick={handleEnroll} disabled={enrolling}>
      {enrolling ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
      )}
      {enrolling ? "Enrolling..." : "Add to My Learning"}
    </Button>
  );
}
