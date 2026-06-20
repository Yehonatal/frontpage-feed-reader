"use client";

import React, { useState, useEffect, useRef } from "react";
import { useApp, FeedItem } from "@/context/AppContext";
import {
  Search,
  CheckSquare,
  Bookmark,
  Eye,
  EyeOff,
  Calendar,
  User,
  ArrowRight,
  LayoutList,
  List,
  LayoutGrid,
  Columns
} from "lucide-react";

interface FeedListProps {
  onSelectItem: (item: FeedItem) => void;
  selectedItemId: string | null;
}

export function FeedList({ onSelectItem, selectedItemId }: FeedListProps) {
  const {
    items,
    preferences,
    updatePreferences,
    activeFeedId,
    activeCategoryId,
    activeFilter,
    searchQuery,
    setSearchQuery,
    toggleReadState,
    toggleBookmarkState,
    markAllAsRead,
    loading,
    feeds,
    categories,
  } = useApp();

  const [confirmMarkAll, setConfirmMarkAll] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Helper to format dates relatively
  const getRelativeTime = (dateStr: string | null) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    
    if (isNaN(diffMs)) return "";

    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  // Title info helper for header
  const getHeaderTitle = () => {
    if (activeFeedId) {
      const feed = feeds.find((f) => f.id === activeFeedId);
      return feed ? feed.title : "Feed Articles";
    }
    if (activeCategoryId) {
      const cat = categories.find((c) => c.id === activeCategoryId);
      return cat ? `${cat.name} Category` : "Category Articles";
    }
    if (activeFilter === "saved") return "Saved Articles";
    if (activeFilter === "unread") return "Unread Articles";
    return "All Articles";
  };

  // Keyboard navigation logic (j/k, s, m, Enter)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid firing when user is typing in search/auth inputs
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "SELECT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (items.length === 0) return;

      if (e.key === "j") {
        e.preventDefault();
        setSelectedIndex((prev) => {
          const next = prev < items.length - 1 ? prev + 1 : prev;
          scrollToItem(next);
          return next;
        });
      } else if (e.key === "k") {
        e.preventDefault();
        setSelectedIndex((prev) => {
          const next = prev > 0 ? prev - 1 : 0;
          scrollToItem(next);
          return next;
        });
      } else if (e.key === "Enter" && selectedIndex >= 0) {
        e.preventDefault();
        const selectedItem = items[selectedIndex];
        onSelectItem(selectedItem);
        // Automatically mark as read when opened via keypress
        if (!selectedItem.isRead) {
          toggleReadState(selectedItem.id, true);
        }
      } else if (e.key === "s" && selectedIndex >= 0) {
        e.preventDefault();
        const selectedItem = items[selectedIndex];
        toggleBookmarkState(selectedItem.id, !selectedItem.isBookmarked);
      } else if (e.key === "m" && selectedIndex >= 0) {
        e.preventDefault();
        const selectedItem = items[selectedIndex];
        toggleReadState(selectedItem.id, !selectedItem.isRead);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [items, selectedIndex]);

  const scrollToItem = (index: number) => {
    const item = items[index];
    if (item && itemRefs.current[item.id]) {
      itemRefs.current[item.id]?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  };

  // Reset selectedIndex when filter/items list changes
  useEffect(() => {
    setSelectedIndex(-1);
  }, [activeFeedId, activeCategoryId, activeFilter, searchQuery]);

  const handleMarkAllRead = () => {
    if (!confirmMarkAll) {
      setConfirmMarkAll(true);
      setTimeout(() => setConfirmMarkAll(false), 5000); // Reset after 5s
    } else {
      markAllAsRead(activeFeedId, activeCategoryId);
      setConfirmMarkAll(false);
    }
  };

  // Layout-specific styling maps
  const getLayoutContainerClass = () => {
    switch (preferences.layout) {
      case "cards":
        return "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 p-6";
      default:
        return "flex flex-col border-t border-border";
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-bg-primary" ref={containerRef}>
      {/* Header bar */}
      <header className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between px-6 py-4 border-b border-border gap-4">
        <div className="flex flex-col">
          <h1 className="font-serif text-lg font-bold tracking-tight text-text-primary capitalize">
            {getHeaderTitle()}
          </h1>
          <span className="text-xs text-text-tertiary">
            {items.length} {items.length === 1 ? "article" : "articles"} found
          </span>
        </div>

        {/* Filter Toolbar controls */}
        <div className="flex items-center gap-2">
          {/* Layout Switcher */}
          <div className="flex items-center border border-border rounded-md bg-bg-secondary p-0.5 select-none">
            <button
              onClick={() => updatePreferences({ layout: "standard" })}
              className={`p-1 rounded-sm transition-all ${
                preferences.layout === "standard"
                  ? "bg-bg-tertiary text-accent"
                  : "text-text-secondary hover:text-text-primary"
              }`}
              title="Standard list"
              aria-label="Standard list layout"
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => updatePreferences({ layout: "compact" })}
              className={`p-1 rounded-sm transition-all ${
                preferences.layout === "compact"
                  ? "bg-bg-tertiary text-accent"
                  : "text-text-secondary hover:text-text-primary"
              }`}
              title="Compact list"
              aria-label="Compact list layout"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => updatePreferences({ layout: "cards" })}
              className={`p-1 rounded-sm transition-all ${
                preferences.layout === "cards"
                  ? "bg-bg-tertiary text-accent"
                  : "text-text-secondary hover:text-text-primary"
              }`}
              title="Card grid"
              aria-label="Card grid layout"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => updatePreferences({ layout: "split" })}
              className={`p-1 rounded-sm transition-all ${
                preferences.layout === "split"
                  ? "bg-bg-tertiary text-accent"
                  : "text-text-secondary hover:text-text-primary"
              }`}
              title="Split pane reader"
              aria-label="Split pane layout"
            >
              <Columns className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Search box */}
          <div className="relative flex-1 sm:flex-none">
            <span className="absolute inset-y-0 left-3 flex items-center text-text-tertiary">
              <Search className="w-3.5 h-3.5" />
            </span>
            <input
              type="search"
              placeholder="Search feed..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-1.5 w-full sm:w-48 text-xs border border-border rounded-md bg-bg-secondary focus:outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent"
              aria-label="Search articles"
            />
          </div>

          {/* Mark all read */}
          {items.some((i) => !i.isRead) && (
            <button
              onClick={handleMarkAllRead}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all border ${
                confirmMarkAll
                  ? "bg-error border-error text-white animate-pulse"
                  : "bg-bg-secondary border-border text-text-secondary hover:bg-bg-tertiary"
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{confirmMarkAll ? "Confirm?" : "Mark Read"}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Items feed */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          // Skeleton screens matching natural content shapes
          <div className="flex flex-col gap-6 p-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex flex-col gap-2 animate-pulse">
                <div className="w-24 h-4 bg-bg-tertiary rounded"></div>
                <div className="w-2/3 h-6 bg-bg-tertiary rounded"></div>
                <div className="w-full h-12 bg-bg-tertiary rounded"></div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center max-w-sm mx-auto gap-4">
            <div className="w-12 h-12 rounded-full bg-accent-subtle flex items-center justify-center text-accent">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="font-serif font-bold text-text-primary text-base">No articles found</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              {searchQuery
                ? "Try checking for spelling errors, adapting your keywords, or clearing filters."
                : "Subscribe to more RSS channels or simulate newsletter delivery to see items."}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-md transition-colors"
              >
                Clear Search Query
              </button>
            )}
          </div>
        ) : (
          <div className={getLayoutContainerClass()} role="feed">
            {items.map((item, idx) => {
              const isSelected = selectedItemId === item.id || selectedIndex === idx;
              const relativeTime = getRelativeTime(item.pubDate);

              // Compact Layout View
              if (preferences.layout === "compact") {
                return (
                  <button
                    key={item.id}
                    ref={(el) => { itemRefs.current[item.id] = el; }}
                    onClick={() => {
                      onSelectItem(item);
                      if (!item.isRead) toggleReadState(item.id, true);
                    }}
                    className={`flex items-center text-left py-2 px-6 border-b border-border-subtle gap-4 group transition-colors select-none ${
                      isSelected
                        ? "bg-bg-tertiary border-l-2 border-l-accent"
                        : "hover:bg-bg-tertiary/40"
                    }`}
                  >
                    {/* Read indicator */}
                    <span
                      className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        item.isRead ? "bg-transparent" : "bg-unread"
                      }`}
                    ></span>

                    <span className="text-xs text-text-tertiary font-medium w-24 truncate">
                      {item.feedTitle}
                    </span>

                    <span
                      className={`text-xs flex-1 truncate transition-colors ${
                        item.isRead
                          ? "text-text-secondary font-regular"
                          : "text-text-primary font-medium"
                      }`}
                    >
                      {item.title}
                    </span>

                    <span className="text-[11px] text-text-tertiary whitespace-nowrap ml-auto">
                      {relativeTime}
                    </span>
                  </button>
                );
              }

              // Card Layout View
              if (preferences.layout === "cards") {
                return (
                  <div
                    key={item.id}
                    ref={(el) => {
                      if (el) {
                        // For card container, we use querySelector for button bindings
                      }
                    }}
                    className={`flex flex-col justify-between bg-surface border rounded-lg p-5 gap-4 transition-all shadow-sm ${
                      isSelected ? "border-accent ring-1 ring-accent" : "border-border hover:shadow-md"
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs text-text-tertiary">
                        <span className="font-semibold">{item.feedTitle}</span>
                        <span title={item.pubDate ? new Date(item.pubDate).toLocaleString() : ""}>
                          {relativeTime}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          onSelectItem(item);
                          if (!item.isRead) toggleReadState(item.id, true);
                        }}
                        className={`text-left font-serif font-semibold text-sm hover:text-accent transition-colors ${
                          item.isRead ? "text-text-secondary" : "text-text-primary"
                        }`}
                      >
                        {item.title}
                      </button>
                      <p className="text-xs text-text-secondary line-clamp-3 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-border-subtle pt-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => toggleReadState(item.id, !item.isRead)}
                          className="p-1 hover:bg-bg-tertiary rounded text-text-tertiary hover:text-text-primary"
                          title={item.isRead ? "Mark as unread" : "Mark as read"}
                        >
                          {item.isRead ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => toggleBookmarkState(item.id, !item.isBookmarked)}
                          className={`p-1 hover:bg-bg-tertiary rounded ${
                            item.isBookmarked ? "text-accent" : "text-text-tertiary hover:text-text-primary"
                          }`}
                          title="Save article"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={() => {
                          onSelectItem(item);
                          if (!item.isRead) toggleReadState(item.id, true);
                        }}
                        className="text-xs font-semibold text-accent hover:text-accent-hover flex items-center gap-0.5"
                      >
                        Read <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              }

              // Standard Layout View (Default)
              return (
                <button
                  key={item.id}
                  ref={(el) => { itemRefs.current[item.id] = el; }}
                  onClick={() => {
                    onSelectItem(item);
                    if (!item.isRead) toggleReadState(item.id, true);
                  }}
                  className={`flex flex-col text-left py-4 px-6 border-b border-border transition-all relative ${
                    isSelected
                      ? "bg-bg-tertiary border-l-4 border-l-accent"
                      : "hover:bg-bg-tertiary/40"
                  }`}
                  aria-selected={isSelected}
                >
                  {/* Relative Source & Time */}
                  <div className="flex items-center gap-2 text-xs text-text-tertiary mb-1">
                    {!item.isRead && (
                      <span className="w-1.5 h-1.5 rounded-full bg-unread flex-shrink-0"></span>
                    )}
                    <span className="font-semibold text-text-secondary">{item.feedTitle}</span>
                    <span>•</span>
                    <span title={item.pubDate ? new Date(item.pubDate).toLocaleString() : ""}>
                      {relativeTime}
                    </span>
                  </div>

                  {/* Title */}
                  <h3
                    className={`font-serif text-sm font-semibold tracking-tight leading-snug mb-1 transition-colors ${
                      item.isRead
                        ? "text-text-secondary font-regular"
                        : "text-text-primary font-semibold hover:text-accent"
                    }`}
                  >
                    {item.title}
                  </h3>

                  {/* Snippet */}
                  <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
