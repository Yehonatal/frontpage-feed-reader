import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { readState } from "@/lib/schema";
import { getAuthUser } from "@/lib/auth-helper";
import { eq, and } from "drizzle-orm";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: itemId } = await params;

  try {
    const { isRead } = await req.json();

    if (isRead) {
      await db
        .insert(readState)
        .values({
          userId: user.id,
          feedItemId: itemId,
        })
        .onConflictDoNothing();
    } else {
      await db
        .delete(readState)
        .where(
          and(
            eq(readState.userId, user.id),
            eq(readState.feedItemId, itemId)
          )
        );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
