"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { authClient } from "@/lib/auth-client";
import sampleFeedsData from "../../data/sample-feeds.json";

// Types
export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface Feed {
  id: string;
  url: string;
  title: string;
  description: string;
  icon: string;
  categoryId: string | null;
  healthStatus: "active" | "stale" | "error";
  lastFetchTime: string;
  lastErrorMessage?: string | null;
}

export interface FeedItem {
  id: string;
  feedId: string;
  title: string;
  description: string;
  content: string;
  author: string;
  url: string;
  pubDate: string | null;
  createdAt: string;
  feedTitle: string;
  feedIcon: string;
  isRead: boolean;
  isBookmarked: boolean;
}

export interface UserPreferences {
  layout: "standard" | "compact" | "cards" | "split";
  refreshInterval: number; // in seconds
  theme: "light" | "dark" | "system";
  fontSize: "small" | "medium" | "large";
  lineHeight: "tight" | "normal" | "loose";
  fontFamily: "sans" | "serif" | "mono";
  dyslexicFont: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
}

export interface AIConfig {
  provider: "openai" | "anthropic" | "gemini" | "custom";
  apiKey: string;
  model: string;
  baseUrl?: string;
}

interface OfflineAction {
  id: string;
  type: "markRead" | "bookmark";
  itemId: string;
  value: boolean;
  timestamp: number;
}

export interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface AppContextType {
  // Auth state
  user: any;
  isPending: boolean;
  isGuest: boolean;
  setGuestMode: (val: boolean) => void;

  // Data states
  categories: Category[];
  feeds: Feed[];
  items: FeedItem[];
  preferences: UserPreferences;
  aiConfig: AIConfig | null;

  // Selections & Filters
  activeFeedId: string | null;
  setActiveFeedId: (id: string | null) => void;
  activeCategoryId: string | null;
  setActiveCategoryId: (id: string | null) => void;
  activeFilter: "all" | "unread" | "saved";
  setActiveFilter: (filter: "all" | "unread" | "saved") => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Operations
  addFeed: (url: string, categoryId: string | null) => Promise<any>;
  deleteFeed: (feedId: string) => Promise<void>;
  editFeed: (feedId: string, updates: { title?: string; categoryId?: string | null }) => Promise<void>;
  addCategory: (name: string) => Promise<Category>;
  deleteCategory: (categoryId: string) => Promise<void>;
  editCategory: (categoryId: string, name: string) => Promise<void>;
  reorderCategories: (orderedCats: Category[]) => Promise<void>;
  toggleReadState: (itemId: string, isRead: boolean) => Promise<void>;
  toggleBookmarkState: (itemId: string, isBookmarked: boolean) => Promise<void>;
  markAllAsRead: (feedId?: string | null, categoryId?: string | null) => Promise<void>;
  refreshFeeds: (feedId?: string | null) => Promise<void>;
  updatePreferences: (prefs: Partial<UserPreferences>) => Promise<void>;
  saveAIConfig: (config: AIConfig | null) => void;

  // AI execution proxy helper
  executeAI: (
    action: "summarize" | "tag" | "weekly-digest" | "categorize-suggest",
    payload: any
  ) => Promise<string>;

  // Loading indicators
  loading: boolean;
  refreshing: boolean;
  isOnline: boolean;

  // Toast System
  toasts: Toast[];
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Initial state constants
const DEFAULT_PREFERENCES: UserPreferences = {
  layout: "standard",
  refreshInterval: 3600,
  theme: "system",
  fontSize: "medium",
  lineHeight: "normal",
  fontFamily: "sans",
  dyslexicFont: false,
  reducedMotion: false,
  highContrast: false,
};

const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== "undefined") {
        return window.localStorage.getItem(key);
      }
    } catch (e) {
      console.warn("localStorage getItem failed:", e);
    }
    return null;
  },
  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(key, value);
      }
    } catch (e) {
      console.warn("localStorage setItem failed:", e);
    }
  },
  removeItem: (key: string): void => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(key);
      }
    } catch (e) {
      console.warn("localStorage removeItem failed:", e);
    }
  }
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: sessionData, isPending } = authClient.useSession() as any;
  const user = sessionData?.user || null;

  // App states
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [aiConfig, setAiConfig] = useState<AIConfig | null>(null);
  
  // Selections
  const [activeFeedId, setActiveFeedId] = useState<string | null>(null);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<"all" | "unread" | "saved">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Loading
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [offlineQueue, setOfflineQueue] = useState<OfflineAction[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      dismissToast(id);
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Monitor online status
  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
      
      const handleOnline = () => {
        setIsOnline(true);
        triggerOfflineSync();
      };
      const handleOffline = () => setIsOnline(false);

      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);

      // Migrate legacy frontpage_ keys to awash_ keys
      try {
        const keysToMigrate = [
          "ai_config",
          "offline_queue",
          "guest_mode",
          "guest_categories",
          "guest_feeds",
          "guest_preferences",
          "guest_bookmarks",
          "guest_read_state",
          "guest_cached_items"
        ];
        keysToMigrate.forEach(k => {
          const oldKey = "frontpage_" + k;
          const newKey = "awash_" + k;
          const val = localStorage.getItem(oldKey);
          if (val !== null && localStorage.getItem(newKey) === null) {
            localStorage.setItem(newKey, val);
          }
        });
      } catch (e) {}

      // Load AI Config (always local storage)
      const storedAI = safeStorage.getItem("awash_ai_config");
      if (storedAI) {
        setAiConfig(JSON.parse(storedAI));
      }

      // Load offline queue
      const storedQueue = safeStorage.getItem("awash_offline_queue");
      if (storedQueue) {
        setOfflineQueue(JSON.parse(storedQueue));
      }

      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }
  }, []);

  // Synchronize document theme class with user preferences
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    
    const applyTheme = () => {
      const root = window.document.documentElement;
      root.classList.remove("light", "dark");
      
      let activeTheme = preferences.theme;
      if (activeTheme === "system") {
        activeTheme = mediaQuery.matches ? "dark" : "light";
      }
      root.classList.add(activeTheme);
    };

    applyTheme();
    mediaQuery.addEventListener("change", applyTheme);
    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [preferences.theme]);

  // Listen to Auth State / Guest Mode toggle to load correct data
  useEffect(() => {
    if (isPending) return;

    if (user) {
      setIsGuest(false);
      loadCloudData();
    } else {
      // Check if user was in guest mode
      const savedGuest = safeStorage.getItem("awash_guest_mode") === "true";
      if (savedGuest) {
        setIsGuest(true);
        loadGuestData();
      } else {
        setLoading(false);
      }
    }
  }, [user, isGuest, isPending]);

  // Load Cloud Data (Authenticated Users)
  const loadCloudData = async () => {
    setLoading(true);
    try {
      // Fetch categories
      const catRes = await fetch("/api/categories");
      const cats = await catRes.json();
      setCategories(Array.isArray(cats) ? cats : []);

      // Fetch feeds
      const feedRes = await fetch("/api/feeds");
      const feedList = await feedRes.json();
      setFeeds(Array.isArray(feedList) ? feedList : []);

      // Fetch preferences
      const prefRes = await fetch("/api/preferences");
      if (prefRes.ok) {
        const prefs = await prefRes.json();
        setPreferences({ ...DEFAULT_PREFERENCES, ...prefs });
      }

      // Fetch items
      await fetchCloudItems();
    } catch (e) {
      console.error("Error loading cloud data:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCloudItems = async () => {
    try {
      const url = new URL("/api/items", window.location.origin);
      if (activeFeedId) url.searchParams.set("feedId", activeFeedId);
      if (activeCategoryId) url.searchParams.set("categoryId", activeCategoryId);
      if (activeFilter === "unread") url.searchParams.set("unread", "true");
      if (activeFilter === "saved") url.searchParams.set("bookmark", "true");
      if (searchQuery) url.searchParams.set("search", searchQuery);

      const itemRes = await fetch(url.toString());
      const itemList = await itemRes.json();
      setItems(Array.isArray(itemList) ? itemList : []);
    } catch (e) {
      console.error("Error fetching cloud items:", e);
    }
  };

  // Re-fetch items when filters change
  useEffect(() => {
    if (user && !isGuest && !loading) {
      fetchCloudItems();
    } else if (isGuest && !loading) {
      filterGuestItems();
    }
  }, [activeFeedId, activeCategoryId, activeFilter, searchQuery]);

  // Load Guest Data (Local Storage Simulator)
  const loadGuestData = async () => {
    setLoading(true);
    try {
      let guestCats: Category[] = [];
      let guestFeeds: Feed[] = [];
      let guestPrefs = DEFAULT_PREFERENCES;
      let guestBookmarks: string[] = [];
      let guestRead: string[] = [];

      // Check if guest categories exist, if not, generate from sample-feeds
      const savedCats = safeStorage.getItem("awash_guest_categories");
      const savedFeeds = safeStorage.getItem("awash_guest_feeds");
      const savedPrefs = safeStorage.getItem("awash_guest_preferences");
      const savedBookmarks = safeStorage.getItem("awash_guest_bookmarks");
      const savedRead = safeStorage.getItem("awash_guest_read_state");

      if (savedCats && savedFeeds) {
        guestCats = JSON.parse(savedCats);
        guestFeeds = JSON.parse(savedFeeds);
      } else {
        // Preload the 19 feeds across 5 categories
        guestCats = sampleFeedsData.categories.map((c, idx) => ({
          id: `guest-cat-${idx}`,
          name: c.name,
          order: idx,
        }));

        guestFeeds = sampleFeedsData.categories.flatMap((c, cIdx) =>
          c.feeds.map((f, fIdx) => ({
            id: `guest-feed-${cIdx}-${fIdx}`,
            url: f.feedUrl,
            title: f.title,
            description: f.description,
            icon: f.siteUrl ? `https://www.google.com/s2/favicons?sz=64&domain=${new URL(f.siteUrl).hostname}` : "",
            categoryId: `guest-cat-${cIdx}`,
            healthStatus: "active" as const,
            lastFetchTime: new Date().toISOString(),
          }))
        );

        safeStorage.setItem("awash_guest_categories", JSON.stringify(guestCats));
        safeStorage.setItem("awash_guest_feeds", JSON.stringify(guestFeeds));
      }

      if (savedPrefs) guestPrefs = JSON.parse(savedPrefs);
      if (savedBookmarks) guestBookmarks = JSON.parse(savedBookmarks);
      if (savedRead) guestRead = JSON.parse(savedRead);

      setCategories(guestCats);
      setFeeds(guestFeeds);
      setPreferences(guestPrefs);

      // In guest mode, fetch and parse feed items on the client using the guest proxy endpoint
      // To improve performance, we fetch items for the first few feeds initially, then cache
      await loadGuestItems(guestFeeds, guestRead, guestBookmarks);
    } catch (e) {
      console.error("Error loading guest data:", e);
    } finally {
      setLoading(false);
    }
  };

  const loadGuestItems = async (
    feedList: Feed[],
    readList: string[],
    bookmarkList: string[]
  ) => {
    // Check if we have cached items
    const cachedItemsStr = safeStorage.getItem("awash_guest_cached_items");
    let cachedItems: FeedItem[] = [];

    if (cachedItemsStr) {
      cachedItems = JSON.parse(cachedItemsStr);
      // Map read/unread & bookmarked states
      const updated = cachedItems.map((item) => ({
        ...item,
        isRead: readList.includes(item.id),
        isBookmarked: bookmarkList.includes(item.id),
      }));
      setItems(updated);
    } else {
      // Fetch initial items for top feeds to make it fast
      const initialFeeds = feedList.slice(0, 5);
      const allItems: FeedItem[] = [];

      for (const f of initialFeeds) {
        try {
          const res = await fetch(`/api/guest/items?url=${encodeURIComponent(f.url)}`);
          if (res.ok) {
            const data = await res.json();
            const feedItems = (data.items || []).map((item: any, idx: number) => ({
              id: `guest-item-${f.id}-${idx}`,
              feedId: f.id,
              title: item.title,
              description: item.description,
              content: item.content,
              author: item.author,
              url: item.url,
              pubDate: item.pubDate,
              createdAt: new Date().toISOString(),
              feedTitle: f.title,
              feedIcon: f.icon,
              isRead: readList.includes(`guest-item-${f.id}-${idx}`),
              isBookmarked: bookmarkList.includes(`guest-item-${f.id}-${idx}`),
            }));
            allItems.push(...feedItems);
          }
        } catch (e) {
          console.error(`Error preloading guest feed ${f.title}:`, e);
        }
      }

      // Sort reverse-chronologically
      allItems.sort((a, b) => {
        const dateA = a.pubDate ? new Date(a.pubDate).getTime() : 0;
        const dateB = b.pubDate ? new Date(b.pubDate).getTime() : 0;
        return dateB - dateA;
      });

      setItems(allItems);
      safeStorage.setItem("awash_guest_cached_items", JSON.stringify(allItems));
    }
  };

  const filterGuestItems = () => {
    const cachedItemsStr = safeStorage.getItem("awash_guest_cached_items");
    if (!cachedItemsStr) return;

    let allItems: FeedItem[] = JSON.parse(cachedItemsStr);
    const readList = JSON.parse(safeStorage.getItem("awash_guest_read_state") || "[]") as string[];
    const bookmarkList = JSON.parse(safeStorage.getItem("awash_guest_bookmarks") || "[]") as string[];

    // Map state
    allItems = allItems.map((item) => ({
      ...item,
      isRead: readList.includes(item.id),
      isBookmarked: bookmarkList.includes(item.id),
    }));

    // Filter
    let filtered = allItems;
    if (activeFeedId) {
      filtered = filtered.filter((i) => i.feedId === activeFeedId);
    } else if (activeCategoryId) {
      const catFeeds = feeds.filter((f) => f.categoryId === activeCategoryId).map((f) => f.id);
      filtered = filtered.filter((i) => catFeeds.includes(i.feedId));
    }

    if (activeFilter === "unread") {
      filtered = filtered.filter((i) => !i.isRead);
    } else if (activeFilter === "saved") {
      filtered = filtered.filter((i) => i.isBookmarked);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (i) =>
          i.title?.toLowerCase().includes(q) ||
          i.description?.toLowerCase().includes(q) ||
          i.content?.toLowerCase().includes(q)
      );
    }

    setItems(filtered);
  };

  // Toggle Guest Mode
  const setGuestMode = (val: boolean) => {
    setIsGuest(val);
    if (val) {
      safeStorage.setItem("awash_guest_mode", "true");
    } else {
      safeStorage.removeItem("awash_guest_mode");
      // Clear guest states from localstorage
      safeStorage.removeItem("awash_guest_categories");
      safeStorage.removeItem("awash_guest_feeds");
      safeStorage.removeItem("awash_guest_cached_items");
      safeStorage.removeItem("awash_guest_bookmarks");
      safeStorage.removeItem("awash_guest_read_state");
      setFeeds([]);
      setCategories([]);
      setItems([]);
    }
  };

  // Offline Actions Queue & Replay
  const queueOfflineAction = (type: "markRead" | "bookmark", itemId: string, value: boolean) => {
    const newAction: OfflineAction = {
      id: crypto.randomUUID(),
      type,
      itemId,
      value,
      timestamp: Date.now(),
    };
    const updated = [...offlineQueue, newAction];
    setOfflineQueue(updated);
    safeStorage.setItem("awash_offline_queue", JSON.stringify(updated));
  };

  const triggerOfflineSync = async () => {
    const queue = JSON.parse(safeStorage.getItem("awash_offline_queue") || "[]") as OfflineAction[];
    if (queue.length === 0 || !navigator.onLine) return;

    console.log(`Replaying ${queue.length} offline actions...`);
    for (const action of queue) {
      try {
        if (action.type === "markRead") {
          await fetch(`/api/items/${action.itemId}/read`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isRead: action.value }),
          });
        } else if (action.type === "bookmark") {
          await fetch(`/api/items/${action.itemId}/bookmark`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isBookmarked: action.value }),
          });
        }
      } catch (e) {
        console.error("Failed to replay action:", action, e);
      }
    }

    // Clear queue
    setOfflineQueue([]);
    safeStorage.removeItem("awash_offline_queue");
  };

  // Operations
  const addFeed = async (url: string, categoryId: string | null) => {
    if (!isOnline && !isGuest) {
      throw new Error("Cannot subscribe to feeds while offline");
    }

    if (isGuest) {
      // Guest implementation
      setRefreshing(true);
      try {
        const res = await fetch(`/api/guest/items?url=${encodeURIComponent(url)}`);
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Failed to load feed");
        }
        const data = await res.json();

        const feedId = `guest-feed-${Date.now()}`;
        const newFeed: Feed = {
          id: feedId,
          url,
          title: data.title || "Untitled Guest Feed",
          description: data.description || "",
          icon: data.icon || `https://www.google.com/s2/favicons?sz=64&domain=${new URL(url).hostname}`,
          categoryId,
          healthStatus: "active",
          lastFetchTime: new Date().toISOString(),
        };

        const updatedFeeds = [...feeds, newFeed];
        setFeeds(updatedFeeds);
        safeStorage.setItem("awash_guest_feeds", JSON.stringify(updatedFeeds));

        // Insert feed items
        const newItems: FeedItem[] = (data.items || []).map((item: any, idx: number) => ({
          id: `guest-item-${feedId}-${idx}`,
          feedId,
          title: item.title,
          description: item.description,
          content: item.content,
          author: item.author,
          url: item.url,
          pubDate: item.pubDate,
          createdAt: new Date().toISOString(),
          feedTitle: newFeed.title,
          feedIcon: newFeed.icon,
          isRead: false,
          isBookmarked: false,
        }));

        const cachedItems = JSON.parse(safeStorage.getItem("awash_guest_cached_items") || "[]") as FeedItem[];
        const updatedItems = [...newItems, ...cachedItems];
        safeStorage.setItem("awash_guest_cached_items", JSON.stringify(updatedItems));
        
        filterGuestItems();
        return newFeed;
      } finally {
        setRefreshing(false);
      }
    } else {
      // Cloud implementation
      const res = await fetch("/api/feeds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, categoryId }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to add feed");
      }

      const newFeed = await res.json();
      setFeeds((prev) => [newFeed, ...prev]);
      await fetchCloudItems();
      return newFeed;
    }
  };

  const deleteFeed = async (feedId: string) => {
    if (isGuest) {
      const updated = feeds.filter((f) => f.id !== feedId);
      setFeeds(updated);
      safeStorage.setItem("awash_guest_feeds", JSON.stringify(updated));

      // Clean up cached items
      const cachedItems = JSON.parse(safeStorage.getItem("awash_guest_cached_items") || "[]") as FeedItem[];
      const remainingItems = cachedItems.filter((i) => i.feedId !== feedId);
      safeStorage.setItem("awash_guest_cached_items", JSON.stringify(remainingItems));
      
      filterGuestItems();
    } else {
      await fetch(`/api/feeds/${feedId}`, { method: "DELETE" });
      setFeeds((prev) => prev.filter((f) => f.id !== feedId));
      await fetchCloudItems();
    }
  };

  const editFeed = async (feedId: string, updates: { title?: string; categoryId?: string | null }) => {
    if (isGuest) {
      const updated = feeds.map((f) => (f.id === feedId ? { ...f, ...updates } : f));
      setFeeds(updated);
      safeStorage.setItem("awash_guest_feeds", JSON.stringify(updated));
      filterGuestItems();
    } else {
      await fetch(`/api/feeds/${feedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      setFeeds((prev) =>
        prev.map((f) => (f.id === feedId ? { ...f, ...updates } : f))
      );
      await fetchCloudItems();
    }
  };

  const addCategory = async (name: string) => {
    if (isGuest) {
      const newCat: Category = {
        id: `guest-cat-${Date.now()}`,
        name,
        order: categories.length,
      };
      const updated = [...categories, newCat];
      setCategories(updated);
      safeStorage.setItem("awash_guest_categories", JSON.stringify(updated));
      return newCat;
    } else {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, order: categories.length }),
      });
      const newCat = await res.json();
      setCategories((prev) => [...prev, newCat]);
      return newCat;
    }
  };

  const deleteCategory = async (categoryId: string) => {
    if (isGuest) {
      const updatedCats = categories.filter((c) => c.id !== categoryId);
      setCategories(updatedCats);
      safeStorage.setItem("awash_guest_categories", JSON.stringify(updatedCats));

      // Uncategorize feeds
      const updatedFeeds = feeds.map((f) =>
        f.categoryId === categoryId ? { ...f, categoryId: null } : f
      );
      setFeeds(updatedFeeds);
      safeStorage.setItem("awash_guest_feeds", JSON.stringify(updatedFeeds));
      filterGuestItems();
    } else {
      await fetch(`/api/categories/${categoryId}`, { method: "DELETE" });
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      setFeeds((prev) =>
        prev.map((f) => (f.categoryId === categoryId ? { ...f, categoryId: null } : f))
      );
      await fetchCloudItems();
    }
  };

  const editCategory = async (categoryId: string, name: string) => {
    if (isGuest) {
      const updated = categories.map((c) => (c.id === categoryId ? { ...c, name } : c));
      setCategories(updated);
      safeStorage.setItem("awash_guest_categories", JSON.stringify(updated));
    } else {
      await fetch(`/api/categories/${categoryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      setCategories((prev) =>
        prev.map((c) => (c.id === categoryId ? { ...c, name } : c))
      );
    }
  };

  const reorderCategories = async (orderedCats: Category[]) => {
    setCategories(orderedCats);
    if (isGuest) {
      safeStorage.setItem("awash_guest_categories", JSON.stringify(orderedCats));
    } else {
      await fetch("/api/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: orderedCats }),
      });
    }
  };

  const toggleReadState = async (itemId: string, isRead: boolean) => {
    // Optimistic UI update
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, isRead } : item))
    );

    if (isGuest) {
      const readList = JSON.parse(safeStorage.getItem("awash_guest_read_state") || "[]") as string[];
      let updatedList = [];
      if (isRead) {
        updatedList = [...readList, itemId];
      } else {
        updatedList = readList.filter((id) => id !== itemId);
      }
      safeStorage.setItem("awash_guest_read_state", JSON.stringify(updatedList));
      filterGuestItems();
    } else {
      if (!isOnline) {
        queueOfflineAction("markRead", itemId, isRead);
      } else {
        await fetch(`/api/items/${itemId}/read`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isRead }),
        });
      }
    }
  };

  const toggleBookmarkState = async (itemId: string, isBookmarked: boolean) => {
    // Optimistic UI update
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, isBookmarked } : item))
    );

    if (isGuest) {
      const bookmarkList = JSON.parse(safeStorage.getItem("awash_guest_bookmarks") || "[]") as string[];
      let updatedList = [];
      if (isBookmarked) {
        updatedList = [...bookmarkList, itemId];
      } else {
        updatedList = bookmarkList.filter((id) => id !== itemId);
      }
      safeStorage.setItem("awash_guest_bookmarks", JSON.stringify(updatedList));
      filterGuestItems();
    } else {
      if (!isOnline) {
        queueOfflineAction("bookmark", itemId, isBookmarked);
      } else {
        await fetch(`/api/items/${itemId}/bookmark`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isBookmarked }),
        });
      }
    }
  };

  const markAllAsRead = async (feedId?: string | null, categoryId?: string | null) => {
    // Optimistic UI update
    setItems((prev) =>
      prev.map((item) => {
        let match = true;
        if (feedId && item.feedId !== feedId) match = false;
        if (categoryId) {
          const catFeeds = feeds.filter((f) => f.categoryId === categoryId).map((f) => f.id);
          if (!catFeeds.includes(item.feedId)) match = false;
        }
        return match ? { ...item, isRead: true } : item;
      })
    );

    if (isGuest) {
      const readList = JSON.parse(safeStorage.getItem("awash_guest_read_state") || "[]") as string[];
      const matchItemIds = items
        .filter((item) => {
          let match = true;
          if (feedId && item.feedId !== feedId) match = false;
          if (categoryId) {
            const catFeeds = feeds.filter((f) => f.categoryId === categoryId).map((f) => f.id);
            if (!catFeeds.includes(item.feedId)) match = false;
          }
          return match;
        })
        .map((item) => item.id);

      const updated = Array.from(new Set([...readList, ...matchItemIds]));
      safeStorage.setItem("awash_guest_read_state", JSON.stringify(updated));
      filterGuestItems();
    } else {
      await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "markAllRead", feedId, categoryId }),
      });
      await fetchCloudItems();
    }
  };

  const refreshFeeds = async (feedId?: string | null) => {
    setRefreshing(true);
    try {
      if (isGuest) {
        // Refresh guest items
        const targetFeeds = feedId ? feeds.filter((f) => f.id === feedId) : feeds;
        const allItems: FeedItem[] = [];
        const readList = JSON.parse(safeStorage.getItem("awash_guest_read_state") || "[]") as string[];
        const bookmarkList = JSON.parse(safeStorage.getItem("awash_guest_bookmarks") || "[]") as string[];

        for (const f of targetFeeds) {
          try {
            const res = await fetch(`/api/guest/items?url=${encodeURIComponent(f.url)}`);
            if (res.ok) {
              const data = await res.json();
              const feedItems = (data.items || []).map((item: any, idx: number) => ({
                id: `guest-item-${f.id}-${idx}`,
                feedId: f.id,
                title: item.title,
                description: item.description,
                content: item.content,
                author: item.author,
                url: item.url,
                pubDate: item.pubDate,
                createdAt: new Date().toISOString(),
                feedTitle: f.title,
                feedIcon: f.icon,
                isRead: readList.includes(`guest-item-${f.id}-${idx}`),
                isBookmarked: bookmarkList.includes(`guest-item-${f.id}-${idx}`),
              }));
              allItems.push(...feedItems);
            }
          } catch (e) {
            console.error(`Error refreshing guest feed ${f.title}:`, e);
          }
        }

        const cachedItems = JSON.parse(safeStorage.getItem("awash_guest_cached_items") || "[]") as FeedItem[];
        // Filter out old items from refreshed feeds to avoid duplicates, then prepend new ones
        const refreshedFeedIds = targetFeeds.map((f) => f.id);
        const filteredCached = cachedItems.filter((i) => !refreshedFeedIds.includes(i.feedId));
        const merged = [...allItems, ...filteredCached];

        // Sort
        merged.sort((a, b) => {
          const dateA = a.pubDate ? new Date(a.pubDate).getTime() : 0;
          const dateB = b.pubDate ? new Date(b.pubDate).getTime() : 0;
          return dateB - dateA;
        });

        safeStorage.setItem("awash_guest_cached_items", JSON.stringify(merged));
        
        // Update last fetch times on feeds
        const updatedFeeds = feeds.map((f) =>
          refreshedFeedIds.includes(f.id) ? { ...f, lastFetchTime: new Date().toISOString() } : f
        );
        setFeeds(updatedFeeds);
        safeStorage.setItem("awash_guest_feeds", JSON.stringify(updatedFeeds));

        filterGuestItems();
      } else {
        // Cloud refresh
        await fetch("/api/feeds/refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ feedId }),
        });

        // Update local state feeds list
        const feedRes = await fetch("/api/feeds");
        const feedList = await feedRes.json();
        setFeeds(Array.isArray(feedList) ? feedList : []);

        await fetchCloudItems();
      }
    } catch (e) {
      console.error("Refresh feeds failed:", e);
    } finally {
      setRefreshing(false);
    }
  };

  const updatePreferences = async (prefs: Partial<UserPreferences>) => {
    const updated = { ...preferences, ...prefs };
    setPreferences(updated);

    if (isGuest) {
      safeStorage.setItem("awash_guest_preferences", JSON.stringify(updated));
    } else {
      await fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
    }
  };

  const saveAIConfig = (config: AIConfig | null) => {
    setAiConfig(config);
    if (config) {
      safeStorage.setItem("awash_ai_config", JSON.stringify(config));
    } else {
      safeStorage.removeItem("awash_ai_config");
    }
  };

  // Helper for making proxied AI calls
  const executeAI = async (
    action: "summarize" | "tag" | "weekly-digest" | "categorize-suggest",
    payload: any
  ): Promise<string> => {
    if (!aiConfig || !aiConfig.apiKey) {
      throw new Error("AI configurations (API key and Provider) are not set.");
    }

    const res = await fetch("/api/ai/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        config: aiConfig,
        action,
        payload,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "AI processing failed");
    }

    const data = await res.json();
    return data.result || "";
  };

  return (
    <AppContext.Provider
      value={{
        user,
        isPending,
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
        searchQuery,
        setSearchQuery,
        addFeed,
        deleteFeed,
        editFeed,
        addCategory,
        deleteCategory,
        editCategory,
        reorderCategories,
        toggleReadState,
        toggleBookmarkState,
        markAllAsRead,
        refreshFeeds,
        updatePreferences,
        saveAIConfig,
        executeAI,
        loading,
        refreshing,
        isOnline,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
