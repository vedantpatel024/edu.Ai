import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation/course";

const patchCourseSchema = z.object({
  visibility: z.enum(["private", "public"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await context.params;
  if (!uuidSchema.safeParse(courseId).success) {
    return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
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
  const parsed = patchCourseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid visibility value." },
      { status: 400 }
    );
  }

  const { data: existing } = await supabase
    .from("courses")
    .select("id, owner_id, status")
    .eq("id", courseId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  if (existing.owner_id !== user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  if (parsed.data.visibility === "public" && existing.status !== "ready") {
    return NextResponse.json(
      { error: "Only ready courses can be published." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("courses")
    .update({
      visibility: parsed.data.visibility,
      published_at:
        parsed.data.visibility === "public" ? new Date().toISOString() : null,
    })
    .eq("id", courseId)
    .eq("owner_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to update course visibility." },
      { status: 500 }
    );
  }

  return NextResponse.json({ visibility: parsed.data.visibility });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await context.params;
  if (!uuidSchema.safeParse(courseId).success) {
    return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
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

  const { error } = await supabase
    .from("courses")
    .delete()
    .eq("id", courseId)
    .eq("owner_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete course." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
