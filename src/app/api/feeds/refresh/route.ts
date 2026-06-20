import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { feed, feedItem } from "@/lib/schema";
import { getAuthUser } from "@/lib/auth-helper";
import { fetchAndParseFeed } from "@/lib/parser";
import { eq, and } from "drizzle-orm";
import { createHash } from "crypto";

function generateItemId(feedId: string, url: string): string {
  return createHash("sha256").update(`${feedId}-${url}`).digest("hex");
}

async function refreshSingleFeed(feedRow: typeof feed.$inferSelect) {
  try {
    const parsedFeed = await fetchAndParseFeed(feedRow.url);
    
    // Update feed status
    await db
      .update(feed)
      .set({
        title: parsedFeed.title || feedRow.title,
        description: parsedFeed.description || feedRow.description,
        icon: parsedFeed.icon || feedRow.icon,
        healthStatus: "active",
        lastFetchTime: new Date(),
        lastErrorMessage: null,
      })
      .where(eq(feed.id, feedRow.id));

    // Insert new items
    if (parsedFeed.items && parsedFeed.items.length > 0) {
      const itemsToInsert = parsedFeed.items.map((item) => {
        const id = generateItemId(feedRow.id, item.url || item.title);
        return {
          id,
          feedId: feedRow.id,
          userId: feedRow.userId,
          title: item.title,
          description: item.description,
          content: item.content,
          author: item.author,
          url: item.url || feedRow.url,
          pubDate: item.pubDate,
          createdAt: new Date(),
        };
      });

      for (const itemRow of itemsToInsert) {
        await db
          .insert(feedItem)
          .values(itemRow)
          .onConflictDoUpdate({
            target: feedItem.id,
            set: {
              title: itemRow.title,
              description: itemRow.description,
              content: itemRow.content,
              author: itemRow.author,
              pubDate: itemRow.pubDate,
            },
          });
      }
    }
    return { id: feedRow.id, success: true };
  } catch (error: any) {
    console.error(`Error refreshing feed ${feedRow.url}:`, error);
    
    // Check if error is due to dead feed or temporary timeout
    const isTimeout = error.name === "AbortError" || error.message?.includes("timeout");
    const healthStatus = isTimeout ? "stale" : "error";

    await db
      .update(feed)
      .set({
        healthStatus,
        lastErrorMessage: error.message || "Failed to fetch and parse feed",
      })
      .where(eq(feed.id, feedRow.id));

    return { id: feedRow.id, success: false, error: error.message };
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { feedId } = await req.json().catch(() => ({ feedId: null }));

    if (feedId) {
      // Refresh specific feed
      const feedRows = await db
        .select()
        .from(feed)
        .where(and(eq(feed.id, feedId), eq(feed.userId, user.id)));

      if (feedRows.length === 0) {
        return NextResponse.json({ error: "Feed not found" }, { status: 404 });
      }

      const result = await refreshSingleFeed(feedRows[0]);
      return NextResponse.json(result);
    } else {
      // Refresh all feeds
      const userFeeds = await db
        .select()
        .from(feed)
        .where(eq(feed.userId, user.id));

      const results = [];
      // Execute sequentially or in small parallel batches to avoid overloading
      for (const feedRow of userFeeds) {
        const result = await refreshSingleFeed(feedRow);
        results.push(result);
      }

      const successCount = results.filter((r) => r.success).length;
      return NextResponse.json({
        success: true,
        total: userFeeds.length,
        successCount,
        results,
      });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
