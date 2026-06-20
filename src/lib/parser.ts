import Parser from "rss-parser";

const parser = new Parser({
  customFields: {
    item: [
      ["content:encoded", "contentEncoded"],
      ["creator", "author"],
      ["dc:creator", "author"],
      ["description", "description"],
    ],
  },
});

export async function fetchAndParseFeed(url: string) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 10000); // 10s timeout

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 FrontpageFeedReader/1.0",
        Accept:
          "application/rss+xml, application/atom+xml, text/xml, application/xml;q=0.9, */*;q=0.8",
      },
      redirect: "follow",
    });

    clearTimeout(id);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // Read bytes to check charset and decode appropriately
    const arrayBuffer = await response.arrayBuffer();
    const contentType = response.headers.get("content-type") || "";
    let charset = "utf-8";

    const charsetMatch = contentType.match(/charset=([^;]+)/i);
    if (charsetMatch) {
      charset = charsetMatch[1].toLowerCase();
    } else {
      // Look inside the XML prologue
      const previewDecoder = new TextDecoder("utf-8");
      // Read first 1000 bytes for encoding check
      const preview = previewDecoder.decode(arrayBuffer.slice(0, 1000));
      const xmlEncodingMatch = preview.match(/<\?xml[^>]+encoding=["']([^"']+)["']/i);
      if (xmlEncodingMatch) {
        charset = xmlEncodingMatch[1].toLowerCase();
      }
    }

    // Normalize standard encodings to TextDecoder names
    if (charset === "windows-1252") {
      charset = "windows-1252";
    } else if (charset === "iso-8859-1") {
      charset = "iso-8859-1";
    }

    let xmlText = "";
    try {
      const decoder = new TextDecoder(charset);
      xmlText = decoder.decode(arrayBuffer);
    } catch {
      const fallbackDecoder = new TextDecoder("utf-8");
      xmlText = fallbackDecoder.decode(arrayBuffer);
    }

    // Parse feed XML string
    const parsed = await parser.parseString(xmlText);

    // Get favicon domain
    let faviconUrl = parsed.image?.url;
    if (!faviconUrl) {
      try {
        const urlObj = new URL(url);
        faviconUrl = `https://www.google.com/s2/favicons?sz=64&domain=${urlObj.hostname}`;
      } catch {
        faviconUrl = "";
      }
    }

    return {
      title: parsed.title || "Untitled Feed",
      description: parsed.description || "",
      siteUrl: parsed.link || url,
      icon: faviconUrl,
      items: (parsed.items || []).map((item: any) => {
        const rawContent = item.contentEncoded || item.content || item.description || "";
        const descriptionSnippet = item.description || item.contentSnippet || item.content || "";

        // Normalize publication date
        let parsedDate: Date | null = null;
        if (item.pubDate || item.isoDate || item.date) {
          const d = new Date(item.pubDate || item.isoDate || item.date);
          if (!isNaN(d.getTime())) {
            parsedDate = d;
          }
        }

        return {
          title: item.title || "Untitled Article",
          description: descriptionSnippet.replace(/<[^>]*>/g, "").substring(0, 300), // Clean tags for excerpt
          content: rawContent,
          author: item.author || item.creator || "",
          url: item.link || "",
          pubDate: parsedDate,
        };
      }),
    };
  } catch (error: any) {
    clearTimeout(id);
    throw error;
  }
}
