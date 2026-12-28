import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation/course";

export async function POST(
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
    .from("enrollments")
    .upsert(
      { user_id: user.id, course_id: courseId },
      { onConflict: "user_id,course_id", ignoreDuplicates: true }
    );

  if (error) {
    return NextResponse.json(
      { error: "Unable to enroll in this course." },
      { status: 403 }
    );
  }

  return NextResponse.json({ enrolled: true });
}
