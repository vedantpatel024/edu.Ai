import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProfileForm } from "@/components/profile/profile-form";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const initialDisplayName =
    profile?.display_name ||
    (typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : "");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Profile
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Manage your account display name and preferences.
        </p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Account Details</CardTitle>
          <CardDescription>
            Your profile information is private to your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            userId={user.id}
            email={user.email ?? ""}
            initialDisplayName={initialDisplayName}
          />
        </CardContent>
      </Card>
    </div>
  );
}
