import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { feedItem, readState, bookmark, feed } from "@/lib/schema";
import { getAuthUser } from "@/lib/auth-helper";
import { eq, and, or, ilike, desc, isNull, isNotNull } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const feedId = searchParams.get("feedId");
  const categoryId = searchParams.get("categoryId");
  const unreadOnly = searchParams.get("unread") === "true";
  const bookmarkedOnly = searchParams.get("bookmark") === "true";
  const search = searchParams.get("search");
  const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
  const offset = parseInt(searchParams.get("offset") || "0");

  try {
    // Build SQL query conditions
    const conditions = [eq(feedItem.userId, user.id)];

    if (feedId) {
      conditions.push(eq(feedItem.feedId, feedId));
    }

    if (categoryId) {
      conditions.push(eq(feed.categoryId, categoryId));
    }

    if (unreadOnly) {
      // In readState table, if it is null, then the item is unread
      conditions.push(isNull(readState.userId));
    }

    if (bookmarkedOnly) {
      // Must be present in bookmark table
      conditions.push(isNotNull(bookmark.userId));
    }

    if (search) {
      conditions.push(
        or(
          ilike(feedItem.title, `%${search}%`),
          ilike(feedItem.description, `%${search}%`),
          ilike(feedItem.content, `%${search}%`)
        ) as any
      );
    }

    const items = await db
      .select({
        id: feedItem.id,
        feedId: feedItem.feedId,
        title: feedItem.title,
        description: feedItem.description,
        content: feedItem.content,
        author: feedItem.author,
        url: feedItem.url,
        pubDate: feedItem.pubDate,
        createdAt: feedItem.createdAt,
        feedTitle: feed.title,
        feedIcon: feed.icon,
        isRead: isNotNull(readState.userId),
        isBookmarked: isNotNull(bookmark.userId),
      })
      .from(feedItem)
      .innerJoin(feed, eq(feed.id, feedItem.feedId))
      .leftJoin(
        readState,
        and(eq(readState.feedItemId, feedItem.id), eq(readState.userId, user.id))
      )
      .leftJoin(
        bookmark,
        and(eq(bookmark.feedItemId, feedItem.id), eq(bookmark.userId, user.id))
      )
      .where(and(...conditions))
      .orderBy(desc(feedItem.pubDate), desc(feedItem.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total unread count for matching filters (for stats)
    // Wait, let's keep it simple and just return the items.
    return NextResponse.json(items);
  } catch (error: any) {
    console.error("Error querying items:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Bulk mark-as-read action
export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { action, feedId, categoryId, itemIds } = await req.json();

    if (action === "markAllRead") {
      // Find all unread items matching feedId or categoryId
      const conditions = [eq(feedItem.userId, user.id)];
      if (feedId) {
        conditions.push(eq(feedItem.feedId, feedId));
      }
      if (categoryId) {
        conditions.push(eq(feed.categoryId, categoryId));
      }

      // Find items
      const unreadItems = await db
        .select({ id: feedItem.id })
        .from(feedItem)
        .innerJoin(feed, eq(feed.id, feedItem.feedId))
        .leftJoin(
          readState,
          and(eq(readState.feedItemId, feedItem.id), eq(readState.userId, user.id))
        )
        .where(and(...conditions, isNull(readState.userId)));

      if (unreadItems.length > 0) {
        // Insert into readState
        const rows = unreadItems.map((item) => ({
          userId: user.id,
          feedItemId: item.id,
        }));
        
        // Batch insert
        for (const row of rows) {
          await db
            .insert(readState)
            .values(row)
            .onConflictDoNothing();
        }
      }

      return NextResponse.json({ success: true, count: unreadItems.length });
    } else if (action === "markSelectedRead" && Array.isArray(itemIds)) {
      for (const id of itemIds) {
        await db
          .insert(readState)
          .values({ userId: user.id, feedItemId: id })
          .onConflictDoNothing();
      }
      return NextResponse.json({ success: true, count: itemIds.length });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
