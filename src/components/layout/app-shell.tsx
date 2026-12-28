"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Compass,
  CreditCard,
  User,
  PlusCircle,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createClient, getSupabasePublicEnv } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";

const NAV_ITEMS = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/app/my-learning", label: "My Learning", icon: BookOpen, exact: false },
  { href: "/app/explore", label: "Explore Courses", icon: Compass, exact: false },
  { href: "/app/billing", label: "Billing", icon: CreditCard, exact: false },
  { href: "/app/profile", label: "Profile", icon: User, exact: false },
];

export function AppShell({
  children,
  userEmail,
  displayName,
}: {
  children: React.ReactNode;
  userEmail?: string | null;
  displayName?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [navigatingTo, setNavigatingTo] = React.useState<string | null>(null);
  const isNavigating = navigatingTo !== null && navigatingTo !== pathname;

  function handleNavClick(href: string) {
    setMobileOpen(false);
    if (href !== pathname) {
      setNavigatingTo(href);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const env = getSupabasePublicEnv();
      if (env) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
      router.push("/login");
      router.refresh();
    } catch {
      toast({
        title: "Sign out failed",
        description: "Please try again.",
        variant: "error",
      });
    } finally {
      setSigningOut(false);
    }
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <BrandLogo href="/app" />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-1">
          <Button asChild className="w-full justify-start gap-2">
            <Link
              href="/app/courses/new"
              onClick={() => handleNavClick("/app/courses/new")}
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Create New Course
            </Link>
          </Button>
        </div>

        <nav aria-label="Application navigation" className="space-y-1 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const isPending = isNavigating && navigatingTo === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => handleNavClick(item.href)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 active:scale-[0.98]",
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-2xs"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] hover:translate-x-0.5"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {isPending && (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[var(--accent-primary)] animate-ping"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4 px-2 space-y-3">
        {(displayName || userEmail) && (
          <div className="min-w-0">
            {displayName && (
              <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                {displayName}
              </p>
            )}
            {userEmail && (
              <p className="truncate text-xs text-[var(--text-muted)]">
                {userEmail}
              </p>
            )}
          </div>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full justify-start gap-2 text-[var(--text-secondary)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {signingOut ? "Signing out..." : "Sign out"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-page)] flex flex-col lg:flex-row">
      {isNavigating && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[var(--accent-soft)]"
        >
          <div className="h-full w-full bg-[var(--accent-primary)] animate-nav-progress" />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)] lg:p-4 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden">
        <BrandLogo href="/app" />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="animate-slide-in-left relative z-50 flex w-72 max-w-[85vw] flex-col bg-[var(--bg-surface)] p-4 shadow-xl">
            {navContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div
          key={pathname}
          className="animate-fade-in-up mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </div>
      </main>
    </div>
  );
}
