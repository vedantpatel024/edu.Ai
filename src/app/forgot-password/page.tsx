"use client";

import * as React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient, getSupabasePublicEnv } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    const env = getSupabasePublicEnv();
    if (!env) {
      setError("Authentication is not configured yet.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (resetError) {
        setError("Unable to send reset email right now. Please try again.");
        return;
      }
      setSent(true);
    } catch {
      setError("Unable to send reset email right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-page)] px-4 py-12">
      <div className="mb-8">
        <BrandLogo href="/" />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Reset password</CardTitle>
          <CardDescription>
            Enter your account email and we will send a recovery link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4">
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-[var(--success-soft)] px-3.5 py-2.5 text-sm text-emerald-800"
              >
                If an account exists for that email, a password reset link has
                been sent.
              </div>
              <Button asChild variant="outline" className="w-full">
                <Link href="/login">Back to sign in</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
                  htmlFor="reset-email"
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  Email <span className="text-[var(--danger)]">*</span>
                </label>
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Sending link..." : "Send reset link"}
              </Button>
              <p className="text-center text-sm text-[var(--text-secondary)]">
                <Link
                  href="/login"
                  className="font-medium text-[var(--accent-text)] hover:underline"
                >
                  Back to sign in
                </Link>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
