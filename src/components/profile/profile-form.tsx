"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";

export function ProfileForm({
  userId,
  email,
  initialDisplayName,
}: {
  userId: string;
  email: string;
  initialDisplayName: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [displayName, setDisplayName] = React.useState(initialDisplayName);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmed = displayName.trim();
    if (trimmed.length < 2 || trimmed.length > 80) {
      setError("Display name must be between 2 and 80 characters.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const [{ error: updateErr }] = await Promise.all([
        supabase
          .from("profiles")
          .upsert({ id: userId, display_name: trimmed }, { onConflict: "id" }),
        supabase.auth.updateUser({
          data: { display_name: trimmed },
        }),
      ]);

      if (updateErr) {
        setError("Could not save profile changes.");
        return;
      }

      toast({
        title: "Profile updated",
        variant: "success",
      });
      router.refresh();
    } catch {
      setError("Unexpected error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-4" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="profile-email"
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          Email
        </label>
        <Input id="profile-email" value={email} disabled readOnly />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="profile-name"
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          Display name <span className="text-[var(--danger)]">*</span>
        </label>
        <Input
          id="profile-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={80}
          required
        />
      </div>

      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save changes"}
      </Button>
    </form>
  );
}
