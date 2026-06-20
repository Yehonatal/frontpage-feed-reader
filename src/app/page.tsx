"use client";

import React, { useState, useEffect } from "react";
import { useApp, FeedItem } from "@/context/AppContext";
import { LandingPage } from "@/components/LandingPage";
import { Sidebar } from "@/components/Sidebar";
import { FeedList } from "@/components/FeedList";
import { ArticleReader } from "@/components/ArticleReader";
import { AnalyticsView } from "@/components/AnalyticsView";
import { NewsletterSimulator } from "@/components/NewsletterSimulator";
import { Menu, X, WifiOff, RefreshCw, HelpCircle, BookOpen } from "lucide-react";

export default function Home() {
  const {
    user,
    isGuest,
    loading,
    preferences,
    isOnline,
    refreshing,
    refreshFeeds,
    toasts,
    dismissToast,
  } = useApp();

  // Active workspace state controls
  const [activeSection, setActiveSection] = useState<"reader" | "analytics">("reader");
  const [selectedItem, setSelectedItem] = useState<FeedItem | null>(null);
  
  // Mobile sidebar controls
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  
  // Newsletter simulator control
  const [newsletterSimOpen, setNewsletterSimOpen] = useState(false);

  // Keyboard shortcut overlay control
  const [showShortcutsOverlay, setShowShortcutsOverlay] = useState(false);

  // Global keybind for shortcuts overlay
  React.useEffect(() => {
    const handleKeyShortcut = (e: KeyboardEvent) => {
      if (e.key === "?" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        setShowShortcutsOverlay((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyShortcut);
    return () => window.removeEventListener("keydown", handleKeyShortcut);
  }, []);

  // Loading screen (Splash)
  if (loading) {
    return <PrintingPressLoader />;
  }

  // Not logged in & not guest -> show Landing Page
  if (!user && !isGuest) {
    return <LandingPage />;
  }

  // Active Theme and font adjustments
  const themeClass = preferences.theme === "dark" ? "dark bg-bg-primary" : "bg-bg-primary";
  const contrastClass = preferences.highContrast ? "theme-high-contrast" : "";

  return (
    <div className={`flex flex-col h-screen overflow-hidden ${themeClass} ${contrastClass}`}>
      {/* Accessibility Keyboard Skip Link */}
      <a href="#main-content" className="skip-link font-semibold">
        Skip to main content
      </a>

      {/* Offline Status Warning banner */}
      {!isOnline && (
        <div className="bg-warning text-white py-1 px-4 text-center text-xs font-semibold flex items-center justify-center gap-2 animate-fade-in select-none">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode. Reading cached feed content. Bookmarks and read toggles will sync when online.</span>
        </div>
      )}

      {/* Application Dashboard Core Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar navigation panel */}
        <div className="hidden md:block">
          <Sidebar
            activeSection={activeSection}
            setActiveSection={setActiveSection}
            onOpenNewsletterSim={() => setNewsletterSimOpen(true)}
          />
        </div>

        {/* Mobile Sidebar overlay navigation drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden bg-black/40 backdrop-blur-xs">
            <div className="relative w-sidebar h-full animate-slide-in">
              <Sidebar
                activeSection={activeSection}
                setActiveSection={(sec) => {
                  setActiveSection(sec);
                  setMobileSidebarOpen(false);
                }}
                onOpenNewsletterSim={() => {
                  setNewsletterSimOpen(true);
                  setMobileSidebarOpen(false);
                }}
              />
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="absolute top-4 right-[-40px] p-2 bg-bg-secondary border border-l-0 border-border rounded-r-md text-text-secondary hover:text-text-primary"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Central Workspace area */}
        <main
          id="main-content"
          className="flex-1 flex flex-col min-w-0 bg-bg-primary relative"
          role="main"
        >
          {/* Mobile Top navigation Bar */}
          <div className="md:hidden flex items-center justify-between px-6 py-4 border-b border-border bg-bg-secondary select-none">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="p-1.5 hover:bg-bg-tertiary rounded text-text-secondary transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-accent tracking-tight text-base">Frontpage</span>
            <button
              onClick={() => refreshFeeds()}
              disabled={refreshing}
              className="p-1.5 hover:bg-bg-tertiary rounded text-text-secondary transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-accent" : ""}`} />
            </button>
          </div>

          {/* Section Router mapping */}
          {activeSection === "analytics" ? (
            <AnalyticsView />
          ) : preferences.layout === "split" ? (
            // Split layout workspace: lists left, details right
            <div className="flex-1 flex divide-x divide-border overflow-hidden">
              <div className="w-full md:w-[360px] flex-shrink-0 flex flex-col overflow-hidden">
                <FeedList
                  onSelectItem={(item) => setSelectedItem(item)}
                  selectedItemId={selectedItem?.id || null}
                />
              </div>
              <div className="flex-1 overflow-hidden">
                {selectedItem ? (
                  <ArticleReader
                    item={selectedItem}
                    onClose={() => setSelectedItem(null)}
                  />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-3">
                    <div className="w-12 h-12 rounded-full bg-bg-tertiary flex items-center justify-center text-text-tertiary">
                      <BookOpen className="w-6 h-6" />
                    </div>
                    <h3 className="font-serif font-bold text-text-primary text-base">
                      No article selected
                    </h3>
                    <p className="text-xs text-text-secondary max-w-xs leading-relaxed">
                      Select an article from the list to begin reading. Use keyboard shortcuts (j/k) to scroll and select.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            // Standard/Compact/Card layouts view
            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 flex flex-col overflow-hidden">
                <FeedList
                  onSelectItem={(item) => setSelectedItem(item)}
                  selectedItemId={selectedItem?.id || null}
                />
              </div>

              {/* Render article as overlay modal in non-split layout modes */}
              {selectedItem && (
                <div className="fixed inset-0 md:relative md:inset-auto md:w-[500px] lg:w-[600px] z-30 flex flex-col bg-surface shadow-2xl md:shadow-none border-l border-border h-full animate-slide-in">
                  <ArticleReader
                    item={selectedItem}
                    onClose={() => setSelectedItem(null)}
                  />
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Floating Shortcut Helper trigger */}
      <button
        onClick={() => setShowShortcutsOverlay(true)}
        className="fixed bottom-4 right-4 p-2 bg-accent hover:bg-accent-hover text-white rounded-full shadow-lg transition-colors z-40 hidden md:block"
        title="Keyboard Shortcuts Guide"
        aria-label="Keyboard Shortcuts"
      >
        <HelpCircle className="w-5 h-5" />
      </button>

      {/* Keyboard Shortcuts overlay */}
      {showShortcutsOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs select-none">
          <div className="bg-surface border border-border rounded-lg shadow-xl p-6 max-w-sm w-full relative flex flex-col gap-4">
            <button
              onClick={() => setShowShortcutsOverlay(false)}
              className="absolute top-4 right-4 text-text-tertiary hover:text-text-primary"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-serif font-bold text-base text-text-primary border-b border-border pb-2">
              Keyboard Shortcuts Guide
            </h3>
            <div className="flex flex-col gap-2.5 text-xs text-text-secondary">
              <div className="flex justify-between items-center">
                <span className="font-medium">Move focus down</span>
                <kbd className="px-2 py-1 bg-bg-tertiary border border-border rounded font-mono text-[10px]">j</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium">Move focus up</span>
                <kbd className="px-2 py-1 bg-bg-tertiary border border-border rounded font-mono text-[10px]">k</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium">Open selected article</span>
                <kbd className="px-2 py-1 bg-bg-tertiary border border-border rounded font-mono text-[10px]">Enter</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium">Toggle saved (bookmark)</span>
                <kbd className="px-2 py-1 bg-bg-tertiary border border-border rounded font-mono text-[10px]">s</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium">Toggle read / unread</span>
                <kbd className="px-2 py-1 bg-bg-tertiary border border-border rounded font-mono text-[10px]">m</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium">Open shortcuts helper</span>
                <kbd className="px-2 py-1 bg-bg-tertiary border border-border rounded font-mono text-[10px]">?</kbd>
              </div>
            </div>
            <button
              onClick={() => setShowShortcutsOverlay(false)}
              className="w-full mt-2 py-2 bg-bg-tertiary hover:bg-bg-primary border border-border rounded text-xs font-semibold"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Inbound Newsletter simulation modal drawer */}
      <NewsletterSimulator
        isOpen={newsletterSimOpen}
        onClose={() => setNewsletterSimOpen(false)}
      />

      {/* Toast notifications container overlay */}
      <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none select-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 p-4 rounded-lg shadow-lg border text-xs font-semibold backdrop-blur-md transition-all duration-300 animate-slide-in ${
              toast.type === "success"
                ? "bg-green-500/10 border-green-500/30 text-green-500"
                : toast.type === "error"
                ? "bg-red-500/10 border-red-500/30 text-red-500"
                : "bg-surface border-border text-text-primary"
            }`}
            role="status"
          >
            <span>{toast.message}</span>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-text-secondary hover:text-text-primary p-0.5 rounded transition-colors"
              aria-label="Dismiss message"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function PrintingPressLoader() {
  const { preferences } = useApp();
  const themeClass = preferences.theme === "dark" ? "dark bg-bg-primary" : "bg-bg-primary";
  const contrastClass = preferences.highContrast ? "theme-high-contrast" : "";

  const messages = [
    "ፍሰቶችን ወደ ተፋሰሱ እየሳብን ነው...",
    "Gathering water streams...",
    "Typesetting reading basin...",
    "Filtering content minerals...",
    "Cleansing digital tracking pixels..."
  ];
  
  const [index, setIndex] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % messages.length);
    }, 1200);
    return () => clearInterval(timer);
  }, []);
  
  return (
    <div className={`flex-1 flex flex-col items-center justify-center text-text-primary min-h-screen select-none transition-colors duration-300 ${themeClass} ${contrastClass}`}>
      <div className="flex flex-col items-center gap-6">
        
        {/* Vintage Basin Block */}
        <div className="border-double border-4 border-text-primary w-24 h-24 flex items-center justify-center relative overflow-hidden bg-bg-secondary/40 shadow-sm rounded-lg">
          {/* Wave animation filling the background */}
          <div className="absolute bottom-0 left-0 right-0 bg-accent/20 animate-basin-liquid w-full" />
          <span className="font-serif text-6xl font-black text-accent select-none z-10 animate-pulse">
            አ
          </span>
        </div>

        {/* Text descriptions */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          <span className="font-serif text-sm tracking-[0.2em] font-bold uppercase text-text-primary">
            አዋሽ · Awash
          </span>
          <div className="text-[10px] text-text-tertiary font-serif italic h-4 flex items-center justify-center">
            {messages[index]}
          </div>
        </div>

      </div>
    </div>
  );
}
