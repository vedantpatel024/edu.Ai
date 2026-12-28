import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation/course";

const bodySchema = z.object({
  completed: z.boolean(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  const { topicId } = await context.params;
  if (!uuidSchema.safeParse(topicId).success) {
    return NextResponse.json({ error: "Invalid topic ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid completion payload." },
      { status: 400 }
    );
  }

  // Verify topic is accessible to this user via RLS
  const { data: topic } = await supabase
    .from("topics")
    .select("id")
    .eq("id", topicId)
    .maybeSingle();

  if (!topic) {
    return NextResponse.json({ error: "Topic not found." }, { status: 404 });
  }

  const { error } = await supabase.from("topic_progress").upsert(
    {
      user_id: user.id,
      topic_id: topicId,
      completed: parsed.data.completed,
      completed_at: parsed.data.completed ? new Date().toISOString() : null,
    },
    { onConflict: "user_id,topic_id" }
  );

  if (error) {
    return NextResponse.json(
      { error: "Failed to save progress." },
      { status: 500 }
    );
  }

  return NextResponse.json({ completed: parsed.data.completed });
}
