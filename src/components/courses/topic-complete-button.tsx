"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function TopicCompleteButton({
  topicId,
  initialCompleted,
  nextTopicHref,
}: {
  topicId: string;
  initialCompleted: boolean;
  nextTopicHref: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [completed, setCompleted] = React.useState(initialCompleted);
  const [saving, setSaving] = React.useState(false);

  async function toggleComplete() {
    const previous = completed;
    const nextValue = !completed;
    setCompleted(nextValue);
    setSaving(true);
    try {
      const res = await fetch(`/api/topics/${topicId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: nextValue }),
      });

      if (!res.ok) {
        setCompleted(previous);
        toast({
          title: "Could not save progress",
          description: "Please try again.",
          variant: "error",
        });
        return;
      }

      toast({
        title: nextValue ? "Topic marked complete" : "Marked as incomplete",
        variant: "success",
      });
      router.refresh();

      if (nextValue && nextTopicHref) {
        router.push(nextTopicHref);
      }
    } catch {
      setCompleted(previous);
      toast({
        title: "Network error",
        description: "Could not update progress.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Button
      type="button"
      variant={completed ? "secondary" : "default"}
      onClick={toggleComplete}
      disabled={saving}
      className="transition-all duration-200"
    >
      {saving ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : completed ? (
        <CheckCircle2
          className="h-4 w-4 text-[var(--success)] animate-scale-in"
          aria-hidden="true"
        />
      ) : (
        <Circle className="h-4 w-4" aria-hidden="true" />
      )}
      {saving
        ? completed
          ? "Completing..."
          : "Updating..."
        : completed
        ? "Completed"
        : "Mark Complete & Continue"}
    </Button>
  );
}
