"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Globe, Loader2, Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function CourseOwnerActions({
  courseId,
  initialVisibility,
  canPublish,
}: {
  courseId: string;
  initialVisibility: "private" | "public";
  canPublish: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [visibility, setVisibility] = React.useState(initialVisibility);
  const [updating, setUpdating] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  async function toggleVisibility() {
    const next = visibility === "public" ? "private" : "public";
    setUpdating(true);
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: next }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Update failed",
          description: data.error || "Could not change visibility.",
          variant: "error",
        });
        return;
      }
      setVisibility(next);
      toast({
        title: next === "public" ? "Course published" : "Course set to private",
        description:
          next === "public"
            ? "Learners can now discover this course in Explore."
            : "This course is now visible only to you.",
        variant: "success",
      });
      router.refresh();
    } catch {
      toast({
        title: "Network error",
        description: "Could not update course visibility.",
        variant: "error",
      });
    } finally {
      setUpdating(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast({
          title: "Delete failed",
          description: "Could not delete this course.",
          variant: "error",
        });
        return;
      }
      toast({
        title: "Course deleted",
        variant: "info",
      });
      router.push("/app/my-learning");
      router.refresh();
    } catch {
      toast({
        title: "Network error",
        description: "Could not delete course.",
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {canPublish && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggleVisibility}
          disabled={updating}
        >
          {visibility === "public" ? (
            <>
              {updating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {updating ? "Updating..." : "Unpublish"}
            </>
          ) : (
            <>
              {updating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {updating ? "Publishing..." : "Publish to Explore"}
            </>
          )}
        </Button>
      )}

      {confirmDelete ? (
        <div className="animate-scale-in flex items-center gap-2 rounded-lg border border-red-200 bg-[var(--danger-soft)] px-3 py-1.5">
          <span className="text-xs font-medium text-red-700">
            Delete permanently?
          </span>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Confirm"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmDelete(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setConfirmDelete(true)}
          className="text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-red-700"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </Button>
      )}
    </div>
  );
}
