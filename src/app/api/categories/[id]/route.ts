import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { category } from "@/lib/schema";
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
    const { name, order } = await req.json();
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (order !== undefined) updateData.order = order;

    await db
      .update(category)
      .set(updateData)
      .where(and(eq(category.id, id), eq(category.userId, user.id)));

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
    // Delete the category. Note: the foreign key cascade settings (onDelete: "set null")
    // will set category_id of feeds to null automatically.
    await db
      .delete(category)
      .where(and(eq(category.id, id), eq(category.userId, user.id)));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
