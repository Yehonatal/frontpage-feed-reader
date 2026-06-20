import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { bookmark } from "@/lib/schema";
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
    const { isBookmarked } = await req.json();

    if (isBookmarked) {
      await db
        .insert(bookmark)
        .values({
          id: crypto.randomUUID(),
          userId: user.id,
          feedItemId: itemId,
          savedAt: new Date(),
        })
        .onConflictDoNothing();
    } else {
      await db
        .delete(bookmark)
        .where(
          and(
            eq(bookmark.userId, user.id),
            eq(bookmark.feedItemId, itemId)
          )
        );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
