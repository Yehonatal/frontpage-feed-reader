import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { feed, feedItem } from "@/lib/schema";
import { getAuthUser } from "@/lib/auth-helper";
import { fetchAndParseFeed } from "@/lib/parser";
import { eq, and, desc } from "drizzle-orm";
import { createHash } from "crypto";

// Helper to hash feed items uniquely
function generateItemId(feedId: string, url: string): string {
  return createHash("sha256").update(`${feedId}-${url}`).digest("hex");
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const feeds = await db
      .select()
      .from(feed)
      .where(eq(feed.userId, user.id))
      .orderBy(desc(feed.createdAt));

    return NextResponse.json(feeds);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { url, categoryId } = await req.json();
    if (!url) {
      return NextResponse.json({ error: "Feed URL is required" }, { status: 400 });
    }

    // Check if user already subscribed
    const existing = await db
      .select()
      .from(feed)
      .where(and(eq(feed.url, url), eq(feed.userId, user.id)));

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "You are already subscribed to this feed" },
        { status: 409 }
      );
    }

    // Try parsing feed to validate
    let parsedFeed;
    try {
      parsedFeed = await fetchAndParseFeed(url);
    } catch (parseError: any) {
      return NextResponse.json(
        { error: `Could not parse feed: ${parseError.message || "Invalid RSS/Atom format"}` },
        { status: 400 }
      );
    }

    const feedId = crypto.randomUUID();
    const newFeed = {
      id: feedId,
      userId: user.id,
      url,
      title: parsedFeed.title,
      description: parsedFeed.description,
      icon: parsedFeed.icon,
      categoryId: categoryId || null,
      healthStatus: "active",
      lastFetchTime: new Date(),
      createdAt: new Date(),
    };

    // Insert feed
    await db.insert(feed).values(newFeed);

    // Insert parsed items
    if (parsedFeed.items && parsedFeed.items.length > 0) {
      const itemsToInsert = parsedFeed.items.map((item) => {
        const id = generateItemId(feedId, item.url || item.title);
        return {
          id,
          feedId,
          userId: user.id,
          title: item.title,
          description: item.description,
          content: item.content,
          author: item.author,
          url: item.url || url,
          pubDate: item.pubDate,
          createdAt: new Date(),
        };
      });

      // Insert items using pg-specific syntax inside neon HTTP client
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

    return NextResponse.json(newFeed);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
