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

export default function SignupPage() {
  const [displayName, setDisplayName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!displayName.trim() || displayName.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    const env = getSupabasePublicEnv();
    if (!env) {
      setError(
        "Authentication is not configured yet. Add Supabase environment variables in .env.local."
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
          },
          emailRedirectTo: `${origin}/auth/callback?next=/app`,
        },
      });

      if (signUpError) {
        setError(signUpError.message || "Could not create account.");
        return;
      }

      if (data.session) {
        window.location.assign("/app");
        return;
      }

      setInfo(
        "Account created. Please check your email to confirm your address before signing in."
      );
    } catch {
      setError("Unable to create account right now. Please try again.");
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
          <CardTitle className="text-2xl">Create your account</CardTitle>
          <CardDescription>
            Start building structured AI courses and tracking your progress.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {info && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-[var(--success-soft)] px-3.5 py-2.5 text-sm text-emerald-800"
              >
                {info}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="signup-name"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Full name <span className="text-[var(--danger)]">*</span>
              </label>
              <Input
                id="signup-name"
                type="text"
                autoComplete="name"
                placeholder="Alex Morgan"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-email"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Email <span className="text-[var(--danger)]">*</span>
              </label>
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-password"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Password <span className="text-[var(--danger)]">*</span>
              </label>
              <Input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <p className="text-xs text-[var(--text-muted)]">
                Minimum 8 characters.
              </p>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-[var(--text-secondary)]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-[var(--accent-text)] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
