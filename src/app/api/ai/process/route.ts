import { NextRequest, NextResponse } from "next/server";
import { getAIAdapter, AIConfig } from "@/lib/ai-adapters";

export async function POST(req: NextRequest) {
  try {
    const { config, action, payload } = (await req.json()) as {
      config: AIConfig;
      action: "summarize" | "tag" | "weekly-digest" | "categorize-suggest";
      payload: any;
    };

    if (!config || !config.provider || !config.apiKey) {
      return NextResponse.json(
        { error: "AI configuration (provider and API key) is required" },
        { status: 400 }
      );
    }

    const adapter = getAIAdapter(config.provider);
    let systemPrompt = "";
    let userPrompt = "";

    if (action === "summarize") {
      const { title, content } = payload as { title: string; content: string };
      systemPrompt =
        "You are an expert reader. Your job is to generate a concise, 1-2 paragraph summary of the provided article. Focus on the core message, key takeaways, and conclusions. Do not repeat the title. Use clear, engaging language.";
      userPrompt = `Title: ${title}\n\nContent:\n${content.substring(0, 15000)}`; // Truncate content to avoid token limits
    } else if (action === "tag") {
      const { title, content } = payload as { title: string; content: string };
      systemPrompt =
        "Analyze the article and output a list of 2-4 short, specific topic tags (e.g. 'React', 'CSS Grid', 'Machine Learning', 'API Design'). Output ONLY a valid JSON array of strings, nothing else. Do not wrap in markdown tags like ```json.";
      userPrompt = `Title: ${title}\n\nContent excerpt:\n${content.substring(0, 4000)}`;
    } else if (action === "weekly-digest") {
      const { articles } = payload as {
        articles: Array<{ title: string; excerpt: string; source: string }>;
      };
      systemPrompt =
        "You are an editor curating a 'Weekly Highlights' newsletter from a user's RSS feed reader. Read the list of articles (with titles, excerpts, and sources). Create a highly readable weekly digest. Start with a 2-sentence executive summary of the week's themes. Then list the top 3-4 stories, highlighting their title, source, and a brief explanation of why they are worth reading. Use clean markdown formatting.";
      userPrompt = `Articles from this week:\n${articles
        .map(
          (a, i) =>
            `${i + 1}. [${a.source}] ${a.title}\nExcerpt: ${a.excerpt}\n---`
        )
        .join("\n")}`;
    } else if (action === "categorize-suggest") {
      const { title, description, categories } = payload as {
        title: string;
        description: string;
        categories: string[];
      };
      systemPrompt =
        "You are a feed organizer. Analyze the feed's title and description, and suggest which category it fits best. Choose from the list of categories provided, or suggest a new, appropriate category if none fit. Return ONLY a valid JSON object in the following format: { \"suggestedCategory\": \"Category Name\", \"reason\": \"A short explanation of why this category fits\" }. Do not wrap in markdown formatting.";
      userPrompt = `Feed Title: ${title}\nFeed Description: ${description}\n\nAvailable Categories:\n${categories.join(
        ", "
      )}`;
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const response = await adapter.execute(config, systemPrompt, userPrompt);
    return NextResponse.json({ result: response.trim() });
  } catch (error: any) {
    console.error("AI execution error:", error);
    return NextResponse.json(
      { error: error.message || "An error occurred while processing with AI" },
      { status: 500 }
    );
  }
}
