"use client";

import React, { useState, useRef } from "react";
import { useApp, Category, Feed } from "@/context/AppContext";
import { authClient } from "@/lib/auth-client";
import {
  Rss,
  Folder,
  Plus,
  Trash,
  Settings,
  PieChart,
  LogOut,
  Sun,
  Moon,
  FileText,
  Check,
  AlertCircle,
  Upload,
  X,
  ChevronDown,
  ChevronRight,
  Sparkles,
  BookOpen,
  Bookmark,
  Mail,
  HelpCircle,
  Laptop
} from "lucide-react";

interface SidebarProps {
  activeSection: "reader" | "analytics";
  setActiveSection: (sec: "reader" | "analytics") => void;
  onOpenNewsletterSim: () => void;
}

export function Sidebar({ activeSection, setActiveSection, onOpenNewsletterSim }: SidebarProps) {
  const {
    user,
    isGuest,
    setGuestMode,
    categories,
    feeds,
    items,
    preferences,
    aiConfig,
    activeFeedId,
    setActiveFeedId,
    activeCategoryId,
    setActiveCategoryId,
    activeFilter,
    setActiveFilter,
    addFeed,
    deleteFeed,
    editFeed,
    addCategory,
    deleteCategory,
    reorderCategories,
    refreshFeeds,
    updatePreferences,
    saveAIConfig,
    refreshing,
    showToast,
  } = useApp();

  // Dialog / State controls
  const [showAddFeed, setShowAddFeed] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [newFeedUrl, setNewFeedUrl] = useState("");
  const [newFeedCatId, setNewFeedCatId] = useState<string>("");
  const [newCatName, setNewCatName] = useState("");
  const [showAddCatForm, setShowAddCatForm] = useState(false);
  
  // OPML state
  const [opmlFiles, setOpmlFiles] = useState<Array<{ title: string; feedUrl: string; category?: string }>>([]);
  const [opmlError, setOpmlError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI settings state
  const [aiProvider, setAiProvider] = useState<"openai" | "anthropic" | "gemini" | "custom">(
    aiConfig?.provider || "openai"
  );
  const [aiApiKey, setAiApiKey] = useState(aiConfig?.apiKey || "");
  const [aiModel, setAiModel] = useState(aiConfig?.model || "");
  const [aiBaseUrl, setAiBaseUrl] = useState(aiConfig?.baseUrl || "");

  // Expanded categories map
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({
    uncategorized: true,
  });

  const [showUserMenu, setShowUserMenu] = useState(false);

  const toggleCatExpand = (catId: string) => {
    setExpandedCats((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  // Close modals and user menu on Escape keypress
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowAddFeed(false);
        setShowSettings(false);
        setShowUserMenu(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Unread counters helper
  const getUnreadCount = (feedId?: string, catId?: string) => {
    let unreadItems = items.filter((i) => !i.isRead);
    if (feedId) {
      unreadItems = unreadItems.filter((i) => i.feedId === feedId);
    } else if (catId) {
      const catFeeds = feeds.filter((f) => f.categoryId === catId).map((f) => f.id);
      unreadItems = unreadItems.filter((i) => catFeeds.includes(i.feedId));
    }
    const count = unreadItems.length;
    return count > 99 ? "99+" : count;
  };

  const getUserInitials = () => {
    if (isGuest) return "GR";
    const name = user?.name || "Member";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Subscribing manually
  const handleAddFeedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeedUrl) return;

    try {
      await addFeed(newFeedUrl, newFeedCatId || null);
      setNewFeedUrl("");
      setShowAddFeed(false);
    } catch (err: any) {
      showToast(err.message || "Failed to subscribe to feed", "error");
    }
  };

  // Adding category
  const handleAddCatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName) return;

    try {
      await addCategory(newCatName);
      setNewCatName("");
      setShowAddCatForm(false);
    } catch (err: any) {
      showToast("Failed to create category", "error");
    }
  };

  // OPML drag & drop + parsing
  const handleOPMLUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOpmlError(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target?.result as string;
        const parser = new DOMParser();
        const xml = parser.parseFromString(text, "text/xml");
        const outlines = xml.querySelectorAll("outline");
        const parsed: Array<{ title: string; feedUrl: string; category?: string }> = [];

        outlines.forEach((node) => {
          const feedUrl = node.getAttribute("xmlUrl") || node.getAttribute("url");
          const title = node.getAttribute("title") || node.getAttribute("text") || "";
          
          if (feedUrl) {
            const parent = node.parentElement;
            let category = undefined;
            if (parent && parent.tagName.toLowerCase() === "outline") {
              category = parent.getAttribute("title") || parent.getAttribute("text") || undefined;
            }
            parsed.push({ title, feedUrl, category });
          }
        });

        if (parsed.length === 0) {
          throw new Error("No subscription feeds found in OPML file.");
        }

        setOpmlFiles(parsed);
      } catch (err: any) {
        setOpmlError(err.message || "Could not parse OPML file.");
      }
    };
    reader.readAsText(file);
  };

  const handleImportOPMLFeeds = async () => {
    if (opmlFiles.length === 0) return;
    
    let count = 0;
    // Map categories that need creating
    const catMap: Record<string, string> = {};
    
    for (const f of opmlFiles) {
      try {
        let catId: string | null = null;
        if (f.category) {
          if (!catMap[f.category]) {
            // Find existing category or create
            const existing = categories.find((c) => c.name.toLowerCase() === f.category!.toLowerCase());
            if (existing) {
              catMap[f.category] = existing.id;
            } else {
              const newCat = await addCategory(f.category);
              catMap[f.category] = newCat.id;
            }
          }
          catId = catMap[f.category];
        }

        // Subscribing
        await addFeed(f.feedUrl, catId);
        count++;
      } catch (err) {
        console.error(`Skipped OPML feed ${f.feedUrl}:`, err);
      }
    }
    
    showToast(`Import complete: Subscribed to ${count} feeds.`, "success");
    setOpmlFiles([]);
    setShowAddFeed(false);
  };

  // Save AI Keys
  const handleSaveAISettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiApiKey) {
      saveAIConfig(null);
    } else {
      saveAIConfig({
        provider: aiProvider,
        apiKey: aiApiKey,
        model: aiModel,
        baseUrl: aiBaseUrl || undefined,
      });
    }
    setShowSettings(false);
  };

  // Sign out
  const handleSignOut = async () => {
    if (isGuest) {
      setGuestMode(false);
      window.location.reload();
    } else {
      await authClient.signOut();
      window.location.reload();
    }
  };

  return (
    <aside className="w-sidebar flex-shrink-0 bg-bg-secondary border-r border-border h-full flex flex-col justify-between">
      {/* Top Section */}
      <div className="flex flex-col flex-1 overflow-y-auto px-4 py-6">
        {/* App Title */}
        <div className="flex items-center justify-between mb-8">
          <span className="font-bold text-accent tracking-tight text-lg">Frontpage</span>
          <button
            onClick={() => refreshFeeds()}
            disabled={refreshing}
            className="p-1 hover:bg-bg-tertiary rounded text-text-secondary transition-colors"
            title="Refresh all feeds"
            aria-label="Refresh all feeds"
          >
            <Rss className={`w-4 h-4 ${refreshing ? "animate-spin text-accent" : ""}`} />
          </button>
        </div>

        {/* Primary Filter List */}
        <nav className="flex flex-col gap-1 mb-8" aria-label="Primary navigation">
          <button
            onClick={() => {
              setActiveSection("reader");
              setActiveFeedId(null);
              setActiveCategoryId(null);
              setActiveFilter("all");
            }}
            className={`flex items-center justify-between px-3 py-2 rounded text-sm font-medium transition-colors ${
              activeSection === "reader" && !activeFeedId && !activeCategoryId && activeFilter === "all"
                ? "bg-accent-subtle text-accent"
                : "hover:bg-bg-tertiary text-text-secondary"
            }`}
          >
            <span className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" /> All Items
            </span>
            <span className="text-xs text-text-tertiary">{getUnreadCount()}</span>
          </button>

          <button
            onClick={() => {
              setActiveSection("reader");
              setActiveFeedId(null);
              setActiveCategoryId(null);
              setActiveFilter("unread");
            }}
            className={`flex items-center justify-between px-3 py-2 rounded text-sm font-medium transition-colors ${
              activeSection === "reader" && activeFilter === "unread"
                ? "bg-accent-subtle text-accent"
                : "hover:bg-bg-tertiary text-text-secondary"
            }`}
          >
            <span className="flex items-center gap-2">
              <FileText className="w-4 h-4" /> Unread
            </span>
            <span className="text-xs text-text-tertiary">{getUnreadCount(undefined, undefined)}</span>
          </button>

          <button
            onClick={() => {
              setActiveSection("reader");
              setActiveFeedId(null);
              setActiveCategoryId(null);
              setActiveFilter("saved");
            }}
            className={`flex items-center justify-between px-3 py-2 rounded text-sm font-medium transition-colors ${
              activeSection === "reader" && activeFilter === "saved"
                ? "bg-accent-subtle text-accent"
                : "hover:bg-bg-tertiary text-text-secondary"
            }`}
          >
            <span className="flex items-center gap-2">
              <Bookmark className="w-4 h-4" /> Saved
            </span>
          </button>

          <button
            onClick={() => {
              setActiveSection("analytics");
              setActiveFeedId(null);
              setActiveCategoryId(null);
            }}
            className={`flex items-center gap-2 px-3 py-2 rounded text-sm font-medium transition-colors ${
              activeSection === "analytics"
                ? "bg-accent-subtle text-accent"
                : "hover:bg-bg-tertiary text-text-secondary"
            }`}
          >
            <PieChart className="w-4 h-4" /> Reading Stats
          </button>
        </nav>

        {/* Categories & Feeds Section */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between px-3">
            <span className="text-xs font-semibold tracking-wider text-text-tertiary uppercase">Feeds</span>
            <button
              onClick={() => setShowAddFeed(true)}
              className="p-1 hover:bg-bg-tertiary rounded text-text-secondary transition-colors"
              title="Subscribe to Feed / OPML"
              aria-label="Subscribe to Feed or OPML"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Grouped Feeds */}
          <div className="flex flex-col gap-2">
            {categories.map((cat) => {
              const catFeeds = feeds.filter((f) => f.categoryId === cat.id);
              const isExpanded = expandedCats[cat.id] ?? false;

              return (
                <div key={cat.id} className="flex flex-col">
                  {/* Category Header */}
                  <div className="flex items-center justify-between px-3 py-1 group">
                    <button
                      onClick={() => {
                        setActiveSection("reader");
                        setActiveCategoryId(cat.id);
                        setActiveFeedId(null);
                        toggleCatExpand(cat.id);
                      }}
                      className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
                        activeCategoryId === cat.id ? "text-accent" : "text-text-primary hover:text-accent"
                      }`}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-text-tertiary" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-text-tertiary" />
                      )}
                      <Folder className="w-4 h-4 text-text-tertiary" />
                      <span>{cat.name}</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-tertiary">{getUnreadCount(undefined, cat.id)}</span>
                      <button
                        onClick={() => deleteCategory(cat.id)}
                        className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-bg-tertiary rounded text-error transition-all"
                        title="Delete category"
                      >
                        <Trash className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Feeds inside Category */}
                  {isExpanded && (
                    <div className="pl-6 flex flex-col gap-0.5 mt-0.5">
                      {catFeeds.map((f) => (
                        <button
                          key={f.id}
                          onClick={() => {
                            setActiveSection("reader");
                            setActiveFeedId(f.id);
                            setActiveCategoryId(null);
                          }}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
                            activeFeedId === f.id
                              ? "bg-bg-tertiary text-accent font-medium"
                              : "hover:bg-bg-tertiary text-text-secondary"
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            {/* Health Dot */}
                            <span
                              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                f.healthStatus === "active"
                                  ? "bg-success"
                                  : f.healthStatus === "stale"
                                  ? "bg-warning"
                                  : "bg-error"
                              }`}
                              title={`Status: ${f.healthStatus}`}
                              role="img"
                              aria-label={`Feed status: ${f.healthStatus}`}
                            ></span>
                            <span className="truncate">{f.title}</span>
                          </span>
                          <span className="text-xs text-text-tertiary">{getUnreadCount(f.id)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Uncategorized Feeds */}
            {feeds.filter((f) => !f.categoryId).length > 0 && (
              <div className="flex flex-col">
                <button
                  onClick={() => toggleCatExpand("uncategorized")}
                  className="flex items-center gap-1.5 px-3 py-1 text-sm font-medium text-text-primary hover:text-accent"
                >
                  {(expandedCats["uncategorized"] ?? false) ? (
                    <ChevronDown className="w-3.5 h-3.5 text-text-tertiary" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-text-tertiary" />
                  )}
                  <Folder className="w-4 h-4 text-text-tertiary" />
                  <span>Uncategorized</span>
                </button>
                {(expandedCats["uncategorized"] ?? false) && (
                  <div className="pl-6 flex flex-col gap-0.5 mt-0.5">
                    {feeds
                      .filter((f) => !f.categoryId)
                      .map((f) => (
                        <button
                          key={f.id}
                          onClick={() => {
                            setActiveSection("reader");
                            setActiveFeedId(f.id);
                            setActiveCategoryId(null);
                          }}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
                            activeFeedId === f.id
                              ? "bg-bg-tertiary text-accent font-medium"
                              : "hover:bg-bg-tertiary text-text-secondary"
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span
                              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                f.healthStatus === "active"
                                  ? "bg-success"
                                  : f.healthStatus === "stale"
                                  ? "bg-warning"
                                  : "bg-error"
                              }`}
                              title={`Status: ${f.healthStatus}`}
                              role="img"
                              aria-label={`Feed status: ${f.healthStatus}`}
                            ></span>
                            <span className="truncate">{f.title}</span>
                          </span>
                          <span className="text-xs text-text-tertiary">{getUnreadCount(f.id)}</span>
                        </button>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom User Area */}
      <div className="border-t border-border p-4 bg-bg-primary relative">
        {showUserMenu && (
          <>
            {/* Click-outside backdrop wrapper */}
            <div 
              className="fixed inset-0 z-20" 
              onClick={() => setShowUserMenu(false)}
            />
            {/* Popover Menu */}
            <div className="absolute bottom-full left-4 right-4 mb-2 bg-surface border border-border rounded-lg shadow-xl p-2 z-30 flex flex-col gap-1 text-text-primary animate-slide-in">
              <div className="px-3 py-2 border-b border-border-subtle mb-1">
                <p className="text-xs font-bold truncate">{isGuest ? "Guest Reader" : user?.name || "Member"}</p>
                <p className="text-[10px] text-text-tertiary truncate">{isGuest ? "Local Workspace" : user?.email}</p>
              </div>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  onOpenNewsletterSim();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded text-xs font-semibold hover:bg-bg-tertiary text-text-secondary transition-colors text-left w-full"
              >
                <Mail className="w-4 h-4" /> Simulate Newsletter
              </button>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  setShowSettings(true);
                }}
                className="flex items-center gap-2 px-3 py-2 rounded text-xs font-semibold hover:bg-bg-tertiary text-text-secondary transition-colors text-left w-full"
              >
                <Settings className="w-4 h-4" /> Settings & AI Config
              </button>

              <div className="border-t border-border-subtle my-1" />

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  handleSignOut();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded text-xs font-semibold text-error hover:bg-error/10 transition-colors text-left w-full"
              >
                <LogOut className="w-4 h-4" /> {isGuest ? "Exit Guest Mode" : "Sign Out"}
              </button>
            </div>
          </>
        )}

        {/* User Card trigger button */}
        <button
          onClick={() => setShowUserMenu(!showUserMenu)}
          className="flex items-center justify-between w-full p-2 hover:bg-bg-tertiary rounded-lg transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-expanded={showUserMenu}
          aria-haspopup="true"
          title="Account options"
        >
          <div className="flex items-center gap-3 truncate">
            {/* Circle Avatar */}
            <div className="w-8 h-8 rounded-full bg-accent-subtle text-accent flex items-center justify-center font-bold text-xs flex-shrink-0">
              {getUserInitials()}
            </div>
            
            <div className="flex flex-col truncate">
              <span className="text-xs font-semibold text-text-primary truncate">
                {isGuest ? "Guest Reader" : user?.name || "Member"}
              </span>
              <span className="text-[10px] text-text-tertiary truncate">
                {isGuest ? "Local Workspace" : user?.email}
              </span>
            </div>
          </div>

          <div className="text-text-tertiary">
            <svg 
              className={`w-3.5 h-3.5 transition-transform duration-200 ${showUserMenu ? "rotate-180" : ""}`}
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </div>
        </button>
      </div>

      {/* Subscription Dialog */}
      {showAddFeed && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => {
            setShowAddFeed(false);
            setOpmlFiles([]);
            setOpmlError(null);
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-surface border border-border rounded-lg shadow-lg p-6 flex flex-col gap-6 relative"
            role="dialog"
            aria-modal="true"
            aria-labelledby="feed-modal-title"
          >
            <button
              onClick={() => {
                setShowAddFeed(false);
                setOpmlFiles([]);
                setOpmlError(null);
              }}
              className="absolute top-4 right-4 text-text-tertiary hover:text-text-primary"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 id="feed-modal-title" className="text-lg font-bold font-serif">Add Feed Subscription</h2>

            <div className="border-b border-border flex gap-4">
              <button className="pb-2 border-b-2 border-accent text-accent text-sm font-semibold">
                RSS URL
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="pb-2 text-text-secondary text-sm hover:text-text-primary"
              >
                Import OPML
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".opml,.xml"
                onChange={handleOPMLUpload}
                className="hidden"
              />
            </div>

            {opmlFiles.length === 0 ? (
              <form onSubmit={handleAddFeedSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="feed-url" className="text-xs font-semibold text-text-secondary">
                    Feed RSS / Atom URL
                  </label>
                  <input
                    id="feed-url"
                    type="url"
                    required
                    autoFocus
                    placeholder="https://example.com/rss.xml"
                    value={newFeedUrl}
                    onChange={(e) => setNewFeedUrl(e.target.value)}
                    className="border border-border rounded px-3 py-2 text-sm bg-bg-primary focus:outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="feed-cat" className="text-xs font-semibold text-text-secondary">
                    Category (Optional)
                  </label>
                  <select
                    id="feed-cat"
                    value={newFeedCatId}
                    onChange={(e) => setNewFeedCatId(e.target.value)}
                    className="border border-border rounded px-3 py-2 text-sm bg-bg-primary focus:outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddCatForm(!showAddCatForm)}
                    className="text-xs text-accent hover:underline flex items-center gap-1"
                  >
                    + Create New Category
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded"
                  >
                    Subscribe
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="text-xs text-text-secondary max-h-40 overflow-y-auto border border-border p-3 rounded bg-bg-secondary">
                  <div className="font-semibold mb-2 text-text-primary">
                    Found {opmlFiles.length} feeds:
                  </div>
                  {opmlFiles.slice(0, 10).map((f, i) => (
                    <div key={i} className="truncate">
                      - {f.title} ({f.feedUrl})
                    </div>
                  ))}
                  {opmlFiles.length > 10 && <div>... and {opmlFiles.length - 10} more</div>}
                </div>
                {opmlError && <div className="text-xs text-error">{opmlError}</div>}
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setOpmlFiles([])}
                    className="px-4 py-2 border border-border rounded text-xs hover:bg-bg-tertiary"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleImportOPMLFeeds}
                    className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded"
                  >
                    Import All
                  </button>
                </div>
              </div>
            )}

            {showAddCatForm && (
              <form onSubmit={handleAddCatSubmit} className="border-t border-border pt-4 flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="New Category Name"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="flex-1 border border-border rounded px-3 py-1 text-xs bg-bg-primary"
                />
                <button
                  type="submit"
                  className="px-3 py-1 bg-bg-tertiary hover:bg-bg-primary border border-border text-xs font-semibold rounded"
                >
                  Create
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Settings & AI Config Dialog */}
      {showSettings && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setShowSettings(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-surface border border-border rounded-lg shadow-lg p-6 flex flex-col gap-6 relative max-h-[90vh] overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
          >
            <button 
              onClick={() => setShowSettings(false)} 
              className="absolute top-4 right-4 text-text-tertiary hover:text-text-primary"
              aria-label="Close settings modal"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 id="settings-modal-title" className="text-lg font-bold font-serif">Workspace Settings</h2>

            {/* AI Config */}
            <form onSubmit={handleSaveAISettings} className="flex flex-col gap-4">
              <h3 className="text-xs font-semibold tracking-wider uppercase text-accent flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Bring Your Own AI Key
              </h3>
              <p className="text-[11px] text-text-secondary leading-relaxed">
                Connect directly to OpenAI, Anthropic, or Google Gemini. Keys are saved securely in your browser's local storage and are never uploaded to our server database.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="ai-prov" className="text-xs font-semibold text-text-secondary">Provider</label>
                  <select
                    id="ai-prov"
                    autoFocus
                    value={aiProvider}
                    onChange={(e) => {
                      const p = e.target.value as any;
                      setAiProvider(p);
                      if (p === "openai") setAiModel("gpt-4o-mini");
                      else if (p === "anthropic") setAiModel("claude-3-5-haiku-20241022");
                      else if (p === "gemini") setAiModel("gemini-1.5-flash");
                    }}
                    className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="gemini">Google Gemini</option>
                    <option value="custom">Custom (Ollama / OpenRouter)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="ai-model" className="text-xs font-semibold text-text-secondary">Model Name</label>
                  <input
                    id="ai-model"
                    type="text"
                    placeholder="e.g. gpt-4o-mini"
                    value={aiModel}
                    onChange={(e) => setAiModel(e.target.value)}
                    className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="ai-key" className="text-xs font-semibold text-text-secondary">API Secret Key</label>
                <input
                  id="ai-key"
                  type="password"
                  placeholder={aiConfig?.apiKey ? "••••••••••••••••" : "Paste your API key here"}
                  value={aiApiKey}
                  onChange={(e) => setAiApiKey(e.target.value)}
                  className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
              </div>
              {aiProvider === "custom" && (
                <div className="flex flex-col gap-1">
                  <label htmlFor="ai-url" className="text-xs font-semibold text-text-secondary">Custom Base Endpoint</label>
                  <input
                    id="ai-url"
                    type="url"
                    placeholder="http://localhost:11434/v1"
                    value={aiBaseUrl}
                    onChange={(e) => setAiBaseUrl(e.target.value)}
                    className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                </div>
              )}

              {/* Layout and Theme preferences */}
              <h3 className="text-xs font-semibold tracking-wider uppercase text-accent border-t border-border pt-4 mt-2">
                UI & Layout Preferences
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-text-secondary">Visual Theme</label>
                  <div className="flex gap-1 border border-border rounded p-0.5 bg-bg-primary">
                    <button
                      type="button"
                      onClick={() => updatePreferences({ theme: "light" })}
                      className={`flex-1 py-1 rounded text-[10px] font-semibold flex items-center justify-center gap-1 ${
                        preferences.theme === "light" ? "bg-bg-tertiary text-accent" : "text-text-secondary"
                      }`}
                    >
                      <Sun className="w-3 h-3" /> Light
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePreferences({ theme: "dark" })}
                      className={`flex-1 py-1 rounded text-[10px] font-semibold flex items-center justify-center gap-1 ${
                        preferences.theme === "dark" ? "bg-bg-tertiary text-accent" : "text-text-secondary"
                      }`}
                    >
                      <Moon className="w-3 h-3" /> Dark
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePreferences({ theme: "system" })}
                      className={`flex-1 py-1 rounded text-[10px] font-semibold flex items-center justify-center gap-1 ${
                        preferences.theme === "system" ? "bg-bg-tertiary text-accent" : "text-text-secondary"
                      }`}
                    >
                      <Laptop className="w-3 h-3" /> Auto
                    </button>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-text-secondary">Feed Layout</label>
                  <select
                    value={preferences.layout}
                    onChange={(e) => updatePreferences({ layout: e.target.value as any })}
                    className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <option value="standard">Standard list</option>
                    <option value="compact">Compact list</option>
                    <option value="cards">Card grid</option>
                    <option value="split">Split pane reader</option>
                  </select>
                </div>
              </div>

              {/* Accessibility Settings */}
              <h3 className="text-xs font-semibold tracking-wider uppercase text-accent border-t border-border pt-4 mt-2">
                Accessibility Options
              </h3>
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.dyslexicFont}
                    onChange={(e) => updatePreferences({ dyslexicFont: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span>Dyslexia-friendly reading font (OpenDyslexic)</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.highContrast}
                    onChange={(e) => updatePreferences({ highContrast: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span>High Contrast text themes</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.reducedMotion}
                    onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span>Reduce UI animation motions</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4 mt-4">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="px-4 py-2 border border-border rounded text-xs hover:bg-bg-tertiary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
}
