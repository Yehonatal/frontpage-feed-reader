"use client";

import React, { useState, useEffect } from "react";
import { useApp, FeedItem } from "@/context/AppContext";
import {
  Bookmark,
  Eye,
  EyeOff,
  ExternalLink,
  Sparkles,
  ChevronLeft,
  BookOpen,
  Calendar,
  User,
  Clock,
  Check,
  AlertCircle
} from "lucide-react";

interface ArticleReaderProps {
  item: FeedItem;
  onClose?: () => void;
}

export function ArticleReader({ item, onClose }: ArticleReaderProps) {
  const {
    toggleReadState,
    toggleBookmarkState,
    executeAI,
    aiConfig,
    categories,
    editFeed,
    feeds,
    preferences,
    updatePreferences,
    showToast,
  } = useApp();

  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiTags, setAiTags] = useState<string[] | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [loadingTags, setLoadingTags] = useState(false);
  const [aiCategorySuggestion, setAiCategorySuggestion] = useState<{
    suggestedCategory: string;
    reason: string;
  } | null>(null);
  const [loadingCatSuggestion, setLoadingCatSuggestion] = useState(false);

  const [showKeyModal, setShowKeyModal] = useState(false);
  const [pendingAIAction, setPendingAIAction] = useState<string | null>(null);
  const [modalProvider, setModalProvider] = useState<"openai" | "anthropic" | "gemini" | "custom">("openai");
  const [modalKey, setModalKey] = useState("");
  const [modalModel, setModalModel] = useState("gpt-4o-mini");

  const { saveAIConfig } = useApp();

  // Reset AI states when switching articles
  useEffect(() => {
    setAiSummary(null);
    setAiTags(null);
    setAiCategorySuggestion(null);
  }, [item.id]);

  // Handle escape keypress to close AI Setup modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowKeyModal(false);
        setPendingAIAction(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Clean and sanitize HTML content natively to prevent XSS
  const getSanitizedContent = (html: string) => {
    if (!html) return "";
    
    // If it's just raw text (doesn't contain tags), wrap paragraphs
    if (!html.includes("<") && !html.includes(">")) {
      return html
        .split("\n\n")
        .map((p) => `<p>${p.replace(/\n/g, "<br/>")}</p>`)
        .join("");
    }

    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");

      // Strip risky tags
      doc.querySelectorAll("script, iframe, frame, object, embed, input, form, button, style, link").forEach((el) => {
        el.remove();
      });

      // Walk all elements and remove styling overrides, inline events, and script URLs
      const allElements = doc.getElementsByTagName("*");
      for (let i = 0; i < allElements.length; i++) {
        const el = allElements[i];
        
        // Block style injection vectors
        el.removeAttribute("style");

        // Strip inline script attributes & handler events
        const attrs = Array.from(el.attributes);
        for (const attr of attrs) {
          if (attr.name.toLowerCase().startsWith("on")) {
            el.removeAttribute(attr.name);
          }
          // Strip javascript schema urls
          if ((attr.name === "href" || attr.name === "src") && attr.value.trim().toLowerCase().startsWith("javascript:")) {
            el.removeAttribute(attr.name);
          }
        }
      }

      // Format all anchors
      doc.querySelectorAll("a").forEach((el) => {
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
        el.classList.add("text-accent", "underline");
      });

      // Enhance code blocks styling
      doc.querySelectorAll("pre, code").forEach((el) => {
        el.classList.add("font-mono", "bg-bg-tertiary", "px-1.5", "py-0.5", "rounded", "text-xs");
      });

      return doc.body.innerHTML;
    } catch {
      return html;
    }
  };

  // Helper to check config and queue if needed
  const checkAIConfig = (actionName: string) => {
    if (!aiConfig || !aiConfig.apiKey) {
      setPendingAIAction(actionName);
      // Pre-fill model name based on provider default
      if (modalProvider === "openai") setModalModel("gpt-4o-mini");
      else if (modalProvider === "anthropic") setModalModel("claude-3-5-haiku-20241022");
      else if (modalProvider === "gemini") setModalModel("gemini-1.5-flash");
      setShowKeyModal(true);
      return false;
    }
    return true;
  };

  const handleModalSaveAndRun = () => {
    if (!modalKey.trim()) {
      showToast("Please provide a valid API key.", "error");
      return;
    }

    const config = {
      provider: modalProvider,
      apiKey: modalKey,
      model: modalModel || (modalProvider === "openai" ? "gpt-4o-mini" : modalProvider === "anthropic" ? "claude-3-5-haiku-20241022" : "gemini-1.5-flash"),
    };

    saveAIConfig(config);
    setShowKeyModal(false);
    setModalKey("");

    // Trigger queued action
    setTimeout(() => {
      if (pendingAIAction === "summary") handleGenerateSummary();
      else if (pendingAIAction === "tag") handleGenerateTags();
      else if (pendingAIAction === "category") handleSuggestCategory();
      setPendingAIAction(null);
    }, 200);
  };

  // AI Operations
  const handleGenerateSummary = async () => {
    if (!checkAIConfig("summary")) return;
    setLoadingSummary(true);
    try {
      const text = item.content || item.description || "";
      const result = await executeAI("summarize", { title: item.title, content: text });
      setAiSummary(result);
    } catch (err: any) {
      showToast(`AI error: ${err.message || "Failed to generate summary"}`, "error");
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleGenerateTags = async () => {
    if (!checkAIConfig("tag")) return;
    setLoadingTags(true);
    try {
      const text = item.content || item.description || "";
      const result = await executeAI("tag", { title: item.title, content: text });
      
      // Parse JSON tags
      try {
        const cleanJson = result.replace(/```json/g, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(cleanJson);
        if (Array.isArray(parsed)) {
          setAiTags(parsed);
        } else {
          setAiTags([result]);
        }
      } catch {
        // Fallback if not valid JSON array
        setAiTags(result.split(",").map((t) => t.trim()));
      }
    } catch (err: any) {
      showToast(`AI error: ${err.message || "Failed to generate tags"}`, "error");
    } finally {
      setLoadingTags(false);
    }
  };

  const handleSuggestCategory = async () => {
    if (!checkAIConfig("category")) return;
    setLoadingCatSuggestion(true);
    try {
      const feed = feeds.find((f) => f.id === item.feedId);
      const catNames = categories.map((c) => c.name);
      
      const result = await executeAI("categorize-suggest", {
        title: feed?.title || item.feedTitle,
        description: feed?.description || "",
        categories: catNames,
      });

      const cleanJson = result.replace(/```json/g, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(cleanJson);
      setAiCategorySuggestion(parsed);
    } catch (err: any) {
      showToast(`AI error: ${err.message || "Failed to suggest category"}`, "error");
    } finally {
      setLoadingCatSuggestion(false);
    }
  };

  const handleApplyCategorySuggestion = async () => {
    if (!aiCategorySuggestion) return;
    try {
      const feed = feeds.find((f) => f.id === item.feedId);
      if (!feed) return;

      // Find or create category
      let cat = categories.find(
        (c) => c.name.toLowerCase() === aiCategorySuggestion.suggestedCategory.toLowerCase()
      );
      
      // If none matches, we skip or use null
      if (cat) {
        await editFeed(feed.id, { categoryId: cat.id });
        showToast(`Feed category successfully updated to '${cat.name}'.`, "success");
      } else {
        showToast(`Suggested category '${aiCategorySuggestion.suggestedCategory}' does not exist yet. Please create it first.`, "info");
      }
      setAiCategorySuggestion(null);
    } catch (err) {
      showToast("Failed to update category.", "error");
    }
  };

  // Typography Class Builders
  const getReaderBodyClass = () => {
    const classes = ["prose", "max-w-none"];
    
    // Font family mapping
    if (preferences.fontFamily === "serif") classes.push("font-serif");
    else if (preferences.fontFamily === "mono") classes.push("font-mono text-xs");
    else classes.push("font-sans");

    // Font size mapping
    if (preferences.fontSize === "small") classes.push("text-xs leading-relaxed");
    else if (preferences.fontSize === "large") classes.push("text-lg leading-loose");
    else classes.push("text-base leading-relaxed");

    // Line heights mapping
    if (preferences.lineHeight === "tight") classes.push("leading-tight");
    else if (preferences.lineHeight === "loose") classes.push("leading-loose");
    else classes.push("leading-normal");

    // OpenDyslexic class check
    if (preferences.dyslexicFont) classes.push("font-dyslexic");

    return classes.join(" ");
  };

  return (
    <article className="flex-1 flex flex-col h-full bg-surface border-l border-border" aria-label="Article reader">
      {/* Reader toolbar header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border gap-4 bg-bg-secondary select-none">
        <div className="flex items-center gap-2">
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 hover:bg-bg-tertiary rounded text-text-secondary transition-colors md:hidden"
              aria-label="Back to article list"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <span className="text-xs font-semibold text-text-secondary truncate max-w-[150px] sm:max-w-xs">
            {item.feedTitle}
          </span>
        </div>

        {/* Reader toolbar controls */}
        <div className="flex items-center gap-2">
          {/* Text Settings dropdown overlay */}
          <div className="flex items-center gap-1 bg-bg-primary border border-border rounded-md p-0.5">
            <button
              onClick={() => updatePreferences({ fontFamily: "sans" })}
              className={`px-2 py-1 text-[10px] font-semibold rounded ${
                preferences.fontFamily === "sans" ? "bg-bg-tertiary text-accent" : "text-text-secondary"
              }`}
            >
              Sans
            </button>
            <button
              onClick={() => updatePreferences({ fontFamily: "serif" })}
              className={`px-2 py-1 text-[10px] font-semibold rounded ${
                preferences.fontFamily === "serif" ? "bg-bg-tertiary text-accent" : "text-text-secondary"
              }`}
            >
              Serif
            </button>
            <button
              onClick={() =>
                updatePreferences({
                  fontSize:
                    preferences.fontSize === "small"
                      ? "medium"
                      : preferences.fontSize === "medium"
                      ? "large"
                      : "small",
                })
              }
              className="px-2 py-1 text-[10px] font-semibold rounded text-text-secondary hover:bg-bg-tertiary"
            >
              Aa Size
            </button>
          </div>

          {/* Action buttons */}
          <button
            onClick={() => toggleReadState(item.id, !item.isRead)}
            className="p-1.5 hover:bg-bg-tertiary rounded text-text-secondary hover:text-text-primary transition-colors"
            title={item.isRead ? "Mark as unread" : "Mark as read"}
          >
            {item.isRead ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          <button
            onClick={() => toggleBookmarkState(item.id, !item.isBookmarked)}
            className={`p-1.5 hover:bg-bg-tertiary rounded transition-colors ${
              item.isBookmarked ? "text-accent" : "text-text-secondary hover:text-text-primary"
            }`}
            title={item.isBookmarked ? "Saved" : "Save article"}
          >
            <Bookmark className="w-4 h-4" />
          </button>

          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 hover:bg-bg-tertiary rounded text-text-secondary hover:text-text-primary transition-colors"
            title="Open in new window"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </header>

      {/* Reader Scrollable Workspace */}
      <div className="flex-1 overflow-y-auto px-8 py-10 max-w-container-content mx-auto w-full">
        {/* Article Metadata */}
        <div className="flex flex-col gap-4 border-b border-border pb-6 mb-8">
          <h2 className="font-serif text-xl md:text-xl font-bold tracking-tight text-text-primary leading-tight">
            {item.title}
          </h2>

          <div className="flex flex-wrap items-center gap-4 text-xs text-text-tertiary">
            {item.author && (
              <span className="flex items-center gap-1 font-semibold text-text-secondary">
                <User className="w-3.5 h-3.5" /> {item.author}
              </span>
            )}
            {item.pubDate && (
              <span className="flex items-center gap-1" title={new Date(item.pubDate).toLocaleString()}>
                <Calendar className="w-3.5 h-3.5" />{" "}
                {new Date(item.pubDate).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />{" "}
              {Math.max(1, Math.round((item.content || item.description || "").split(/\s+/).length / 225))} min read
            </span>
          </div>

          {/* AI trigger dashboard buttons */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-border-subtle">
            <button
              onClick={handleGenerateSummary}
              disabled={loadingSummary}
              className="px-3 py-1.5 bg-bg-secondary hover:bg-bg-tertiary border border-border text-xs font-semibold rounded flex items-center gap-1.5 transition-colors disabled:opacity-60 text-text-secondary"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>{loadingSummary ? "Summarizing..." : "Summarize Article"}</span>
            </button>

            <button
              onClick={handleGenerateTags}
              disabled={loadingTags}
              className="px-3 py-1.5 bg-bg-secondary hover:bg-bg-tertiary border border-border text-xs font-semibold rounded flex items-center gap-1.5 transition-colors disabled:opacity-60 text-text-secondary"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>{loadingTags ? "Tagging..." : "Auto-Tag Topics"}</span>
            </button>

            <button
              onClick={handleSuggestCategory}
              disabled={loadingCatSuggestion}
              className="px-3 py-1.5 bg-bg-secondary hover:bg-bg-tertiary border border-border text-xs font-semibold rounded flex items-center gap-1.5 transition-colors disabled:opacity-60 text-text-secondary"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>{loadingCatSuggestion ? "Analyzing Feed..." : "Suggest Category"}</span>
            </button>
          </div>
        </div>

        {/* AI Action Box Display */}
        {(aiSummary || aiTags || aiCategorySuggestion) && (
          <div className="flex flex-col gap-4 bg-accent-subtle/50 border border-accent/20 rounded-lg p-5 mb-8 text-xs text-text-secondary">
            {/* AI Summary */}
            {aiSummary && (
              <div className="flex flex-col gap-2">
                <div className="font-semibold text-accent flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> AI Summary
                </div>
                <p className="leading-relaxed font-sans">{aiSummary}</p>
              </div>
            )}

            {/* AI Tags */}
            {aiTags && (
              <div className="flex flex-col gap-2 border-t border-accent/10 pt-3">
                <div className="font-semibold text-accent">Auto Topic Tags:</div>
                <div className="flex flex-wrap gap-1.5">
                  {aiTags.map((tag, idx) => (
                    <span key={idx} className="bg-surface border border-accent/20 text-accent px-2 py-0.5 rounded text-[10px] font-semibold">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* AI Category Suggestion */}
            {aiCategorySuggestion && (
              <div className="flex flex-col gap-2 border-t border-accent/10 pt-3">
                <div className="font-semibold text-accent">Smart Category Suggestion:</div>
                <p className="leading-relaxed">
                  We suggest organizing this feed under Category:{" "}
                  <strong className="text-text-primary font-bold">
                    {aiCategorySuggestion.suggestedCategory}
                  </strong>
                  .
                  <br />
                  <span className="italic text-text-tertiary">Reason: {aiCategorySuggestion.reason}</span>
                </p>
                <div className="flex gap-2 mt-1">
                  <button
                    onClick={handleApplyCategorySuggestion}
                    className="px-3 py-1 bg-accent text-white font-semibold rounded text-[10px] flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" /> Apply Move
                  </button>
                  <button
                    onClick={() => setAiCategorySuggestion(null)}
                    className="px-3 py-1 bg-surface border border-border font-semibold rounded text-[10px]"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Clean, comfortable Reading Body */}
        <div
          className={getReaderBodyClass()}
          dangerouslySetInnerHTML={{
            __html: getSanitizedContent(item.content || item.description || ""),
          }}
        />
      </div>

      {showKeyModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs select-none"
          onClick={() => {
            setShowKeyModal(false);
            setPendingAIAction(null);
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-border rounded-lg shadow-xl p-6 max-w-sm w-full relative flex flex-col gap-4 text-text-primary"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reader-ai-modal-title"
          >
            <h3 id="reader-ai-modal-title" className="font-serif font-bold text-base text-text-primary border-b border-border pb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" /> AI Key Required
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              To summarize articles, tag topics, and suggest categories, enter your API key. 
              It is stored locally in your browser and never shared.
            </p>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="modal-prov" className="text-[10px] font-bold text-text-tertiary uppercase">Provider</label>
                <select
                  id="modal-prov"
                  autoFocus
                  value={modalProvider}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setModalProvider(val);
                    if (val === "openai") setModalModel("gpt-4o-mini");
                    else if (val === "anthropic") setModalModel("claude-3-5-haiku-20241022");
                    else if (val === "gemini") setModalModel("gemini-1.5-flash");
                  }}
                  className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="gemini">Google Gemini</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="modal-key" className="text-[10px] font-bold text-text-tertiary uppercase">API Key</label>
                <input
                  id="modal-key"
                  type="password"
                  value={modalKey}
                  onChange={(e) => setModalKey(e.target.value)}
                  placeholder="Paste your API key here..."
                  className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent font-mono"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="modal-model" className="text-[10px] font-bold text-text-tertiary uppercase">Model Name</label>
                <input
                  id="modal-model"
                  type="text"
                  value={modalModel}
                  onChange={(e) => setModalModel(e.target.value)}
                  placeholder="e.g. gpt-4o-mini"
                  className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
              </div>
            </div>

            <div className="flex gap-2 border-t border-border pt-4 justify-end">
              <button
                onClick={() => {
                  setShowKeyModal(false);
                  setPendingAIAction(null);
                }}
                className="px-4 py-2 border border-border rounded text-xs font-semibold hover:bg-bg-tertiary"
              >
                Cancel
              </button>
              <button
                onClick={handleModalSaveAndRun}
                className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded flex items-center gap-1"
              >
                Save & Run
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
