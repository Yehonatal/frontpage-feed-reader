import { NextRequest, NextResponse } from "next/server";
import { fetchAndParseFeed } from "@/lib/parser";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "Feed URL is required" }, { status: 400 });
  }

  try {
    const parsedFeed = await fetchAndParseFeed(url);
    // Return only the parsed items and metadata
    return NextResponse.json(parsedFeed);
  } catch (error: any) {
    console.error(`Guest fetch error for ${url}:`, error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch and parse feed" },
      { status: 500 }
    );
  }
}
