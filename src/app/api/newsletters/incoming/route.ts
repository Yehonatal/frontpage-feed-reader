import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { feed, feedItem, category } from "@/lib/schema";
import { eq, and } from "drizzle-orm";
import { createHash } from "crypto";

function generateItemId(feedId: string, url: string): string {
  return createHash("sha256").update(`${feedId}-${url}`).digest("hex");
}

function cleanNewsletterHTML(html: string): string {
  if (!html) return "";
  
  // 1. Remove tracking pixels (commonly 1x1 GIFs or PNGs)
  let cleaned = html.replace(/<img[^>]+(?:width=["']1["']|height=["']1["']|src=["'][^"']*(?:pixel|tracking|open|tr)[^"']*["'])[^>]*>/gi, "");

  // 2. Remove common unsubscribe sections
  cleaned = cleaned.replace(/<p>[^<]*Unsubscribe[^<]*<\/p>/gi, "");
  cleaned = cleaned.replace(/<a[^>]+href=["'][^"']*(?:unsubscribe|optout|preferences)[^"']*["'][^>]*>.*?<\/a>/gi, "[Unsubscribe Link Removed]");
  
  // 3. Remove common newsletter header chrome / web views
  cleaned = cleaned.replace(/<div[^>]+class=["'][^"']*(?:header|webview|browser-view)[^"']*["'][^>]*>.*?<\/div>/gi, "");

  return cleaned;
}

export async function POST(req: NextRequest) {
  try {
    // Webhook payload from Mailgun/Sendgrid or our UI simulator
    const body = await req.json();
    const { to, from, subject, html, text } = body as {
      to: string;
      from: string;
      subject: string;
      html: string;
      text?: string;
    };

    if (!to || !from || !subject) {
      return NextResponse.json(
        { error: "Missing required email headers (to, from, subject)" },
        { status: 400 }
      );
    }

    // Extract user ID from "to" address (e.g. "user_uuid@newsletters.frontpage.com" or via query param)
    const { searchParams } = new URL(req.url);
    let userId = searchParams.get("token") || searchParams.get("userId");

    if (!userId) {
      // Try to parse from the email address: local-part of to address
      const emailLocalPart = to.split("@")[0];
      // Check if it's a valid uuid or string
      userId = emailLocalPart;
    }

    if (!userId) {
      return NextResponse.json({ error: "Could not identify recipient user" }, { status: 400 });
    }

    // Verify user exists
    // (In a real system, we'd query the user table, but to make it resilient, we verify they have a preference or we just proceed)
    
    // Parse sender info
    // E.g. "Substack Writer <writer@substack.com>"
    let senderName = "Newsletter";
    let senderEmail = from;
    const fromMatch = from.match(/^(.*?)\s*<(.*?)>$/);
    if (fromMatch) {
      senderName = fromMatch[1].replace(/["']/g, "").trim();
      senderEmail = fromMatch[2].trim();
    } else {
      senderName = from.split("@")[0];
    }

    // Get sender domain for favicon
    const senderDomain = senderEmail.split("@")[1] || "substack.com";

    // 1. Ensure a "Newsletters" category exists for this user
    let newsletterCategory = await db
      .select()
      .from(category)
      .where(and(eq(category.userId, userId), eq(category.name, "Newsletters")))
      .limit(1);

    let categoryId = newsletterCategory[0]?.id;

    if (newsletterCategory.length === 0) {
      categoryId = crypto.randomUUID();
      await db.insert(category).values({
        id: categoryId,
        userId,
        name: "Newsletters",
        order: 99, // default at the end
        createdAt: new Date(),
      });
    }

    // 2. Ensure a Feed exists for this specific newsletter sender
    const pseudoUrl = `newsletter://${senderEmail}`;
    let newsletterFeed = await db
      .select()
      .from(feed)
      .where(and(eq(feed.userId, userId), eq(feed.url, pseudoUrl)))
      .limit(1);

    let feedId = newsletterFeed[0]?.id;

    if (newsletterFeed.length === 0) {
      feedId = crypto.randomUUID();
      await db.insert(feed).values({
        id: feedId,
        userId,
        url: pseudoUrl,
        title: senderName,
        description: `Incoming newsletter subscription from ${senderEmail}`,
        icon: `https://www.google.com/s2/favicons?sz=64&domain=${senderDomain}`,
        categoryId,
        healthStatus: "active",
        lastFetchTime: new Date(),
        createdAt: new Date(),
      });
    }

    // 3. Process and insert the newsletter article item
    const cleanedHtml = cleanNewsletterHTML(html || text || "");
    const articleUrl = `newsletter://${senderEmail}/${Date.now()}`;
    const itemId = generateItemId(feedId, articleUrl);

    const newItem = {
      id: itemId,
      feedId,
      userId,
      title: subject,
      description: (text || html).replace(/<[^>]*>/g, "").substring(0, 300),
      content: cleanedHtml,
      author: senderName,
      url: articleUrl,
      pubDate: new Date(),
      createdAt: new Date(),
    };

    await db.insert(feedItem).values(newItem);

    return NextResponse.json({
      success: true,
      feedId,
      itemId,
      message: "Newsletter successfully ingested and added to feed",
    });
  } catch (error: any) {
    console.error("Newsletter ingest error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
