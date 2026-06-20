import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { feed } from "@/lib/schema";
import { getAuthUser } from "@/lib/auth-helper";
import { eq, and } from "drizzle-orm";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const { title, categoryId } = await req.json();
    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    // Set to null if explicitly provided as null (Uncategorized)
    if (categoryId !== undefined) updateData.categoryId = categoryId;

    await db
      .update(feed)
      .set(updateData)
      .where(and(eq(feed.id, id), eq(feed.userId, user.id)));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    await db
      .delete(feed)
      .where(and(eq(feed.id, id), eq(feed.userId, user.id)));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
