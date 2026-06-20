"use client";

import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { X, Mail, Send, AlertCircle, Copy, Check } from "lucide-react";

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

interface NewsletterSimulatorProps {
  isOpen: boolean;
  onClose: () => void;
}

const SUBSTACK_TEMPLATE = `
<div style="background-color: #fafafa; font-family: Helvetica, Arial, sans-serif; padding: 20px;">
  <!-- Header Chrome -->
  <div style="text-align: center; border-bottom: 1px solid #ddd; padding-bottom: 15px; margin-bottom: 20px;">
    <p style="font-size: 11px; color: #888;">You are reading Substack Essays. <a href="https://substack.com" style="color: #ff6600;">View in browser</a></p>
  </div>

  <!-- Content -->
  <div style="background-color: #fff; border: 1px solid #ddd; border-radius: 8px; padding: 30px; max-w: 600px; margin: 0 auto;">
    <h1 style="font-family: Georgia, serif; font-size: 26px; color: #111; margin-top: 0;">The Philosophy of Minimal Interface Design</h1>
    <p style="color: #666; font-size: 14px;">Written by Eleanor Vance • June 20, 2026</p>
    
    <p style="font-size: 16px; line-height: 1.6; color: #333;">
      In an era dominated by aggressive notifications, sticky headers, and pop-up modals, interface design has lost its respect for reader focus. 
      Minimalism is not about empty space or using cool gray shades. It is about a structural respect for the user's finite attention span.
    </p>
    
    <blockquote style="border-left: 3px solid #ff6600; padding-left: 15px; margin-left: 0; font-style: italic; color: #555;">
      "A designer knows he has achieved perfection not when there is nothing left to add, but when there is nothing left to take away." — Antoine de Saint-Exupéry
    </blockquote>
    
    <p style="font-size: 16px; line-height: 1.6; color: #333;">
      A clean reading environment should feel like a well-organized desk. It should provide quiet breathing room for deep comprehension.
    </p>
  </div>

  <!-- Footer Unsubscribe Chrome & Tracker Pixel -->
  <div style="text-align: center; margin-top: 30px; font-size: 11px; color: #888;">
    <p>Sent to you from Substack. If you no longer wish to receive this, <a href="https://substack.com/unsubscribe/123" style="color: #888; text-decoration: underline;">unsubscribe</a> here.</p>
    <p>Substack Inc, 111 Sutter St, San Francisco, CA 94104</p>
    
    <!-- Tracking Pixel (1x1 transparent image) -->
    <img src="https://example.com/pixel.gif?track_open=true&user_id=eleanor" width="1" height="1" style="display:none;" />
  </div>
</div>
`;

const TLDR_TEMPLATE = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 15px;">
  <!-- TLDR Header -->
  <div style="background-color: #ffde17; padding: 20px; text-align: center; font-weight: bold; font-size: 24px; border-radius: 6px 6px 0 0;">
    TLDR Daily
  </div>
  
  <div style="border: 1px solid #eee; padding: 20px; border-top: none;">
    <p style="color: #666; font-size: 13px;">Byte-sized tech news for busy software engineers. ⚡</p>
    
    <h3 style="color: #ff6600; border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-top: 25px;">📱 BIG TECH</h3>
    
    <div style="margin-bottom: 20px;">
      <p style="font-weight: bold; margin-bottom: 5px;">
        <a href="https://nextjs.org" style="color: #000; text-decoration: none;">Next.js 16 is Officially Released (5 min read)</a>
      </p>
      <p style="font-size: 14px; color: #333; line-height: 1.5; margin-top: 0;">
        Vercel has released Next.js 16 featuring React 19 integration, compiled turbopack builds by default, and a zero-config caching standard. 
        It boasts a 30% reduction in client-side bundle sizes.
      </p>
    </div>

    <h3 style="color: #ff6600; border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-top: 25px;">🚀 STARTUPS & DEV</h3>
    
    <div style="margin-bottom: 20px;">
      <p style="font-weight: bold; margin-bottom: 5px;">
        <a href="https://better-auth.com" style="color: #000; text-decoration: none;">Better Auth Shakes Up Next.js Ecosystem (3 min read)</a>
      </p>
      <p style="font-size: 14px; color: #333; line-height: 1.5; margin-top: 0;">
        A new developer-first authentication library called Better Auth has reached v1.0. It features built-in multi-tenant adapters, 
        passkey support, database schema generator, and Next.js middlewares.
      </p>
    </div>

    <!-- Tracking Pixel & Footer -->
    <div style="border-t: 1px solid #eee; pt-15; text-align: center; font-size: 11px; color: #999; margin-top: 30px;">
      <p>You can <a href="https://tldr.co/opt-out" style="color: #999;">update preferences</a> or <a href="https://tldr.co/unsubscribe" style="color: #999;">unsubscribe</a> at any time.</p>
      <img src="https://tldr.co/tr/open/tracking.gif" width="1" height="1" style="visibility:hidden;" />
    </div>
  </div>
</div>
`;

export function NewsletterSimulator({ isOpen, onClose }: NewsletterSimulatorProps) {
  const { user, isGuest, showToast } = useApp();

  // Handle escape keypress
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);
  const [sender, setSender] = useState("Substack Essays <writer@substack.com>");
  const [subject, setSubject] = useState("The Philosophy of Minimal Interface Design");
  const [htmlBody, setHtmlBody] = useState(SUBSTACK_TEMPLATE);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Target ingest token
  const IngestToken = isGuest ? "guest_user_token" : user?.id || "";
  const mockEmailAddress = `${IngestToken.substring(0, 8)}@newsletters.frontpage.com`;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(mockEmailAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === "substack") {
      setSender("Substack Essays <writer@substack.com>");
      setSubject("The Philosophy of Minimal Interface Design");
      setHtmlBody(SUBSTACK_TEMPLATE);
    } else if (val === "tldr") {
      setSender("TLDR daily <digest@tldr.co>");
      setSubject("TLDR: Next.js 16 & Better Auth release!");
      setHtmlBody(TLDR_TEMPLATE);
    }
  };

  const handleSimulateSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSuccessMsg(null);

    try {
      // Simulate real HTTP Ingest webhook hit
      const res = await fetch(`/api/newsletters/incoming?token=${IngestToken}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: mockEmailAddress,
          from: sender,
          subject,
          html: htmlBody,
          text: htmlBody.replace(/<[^>]*>/g, ""),
        }),
      });

      if (!res.ok) {
        throw new Error("Simulation request failed");
      }

      setSuccessMsg(
        "Newsletter simulated successfully! Check your sidebar for a new 'Newsletters' category containing this publication. Trackers and unsubscribe links were stripped."
      );
      
      // If guest, alert them they need to reload/refresh the feeds list
      if (isGuest) {
        // Set guest mock items cache
        const cachedItemsStr = safeStorage.getItem("frontpage_guest_cached_items");
        const cachedItems = cachedItemsStr ? JSON.parse(cachedItemsStr) : [];
        
        // Setup new feed item
        const feedId = `guest-feed-newsletters`;
        const itemId = `guest-item-newsletter-${Date.now()}`;
        
        // Ensure guest category exists
        const guestCatsStr = safeStorage.getItem("frontpage_guest_categories");
        const guestCats = guestCatsStr ? JSON.parse(guestCatsStr) : [];
        if (!guestCats.some((c: any) => c.name === "Newsletters")) {
          guestCats.push({ id: "guest-cat-newsletters", name: "Newsletters", order: 99 });
          safeStorage.setItem("frontpage_guest_categories", JSON.stringify(guestCats));
        }

        // Ensure feed exists
        const guestFeedsStr = safeStorage.getItem("frontpage_guest_feeds");
        const guestFeeds = guestFeedsStr ? JSON.parse(guestFeedsStr) : [];
        if (!guestFeeds.some((f: any) => f.id === feedId)) {
          guestFeeds.push({
            id: feedId,
            url: `newsletter://writer@substack.com`,
            title: sender.split("<")[0].trim(),
            description: "Simulated Guest Newsletter",
            icon: "https://www.google.com/s2/favicons?sz=64&domain=substack.com",
            categoryId: "guest-cat-newsletters",
            healthStatus: "active",
            lastFetchTime: new Date().toISOString(),
          });
          safeStorage.setItem("frontpage_guest_feeds", JSON.stringify(guestFeeds));
        }

        const newItem = {
          id: itemId,
          feedId,
          title: subject,
          description: "A simulated newsletter demonstrating tracker stripping and cleaning",
          content: htmlBody,
          author: sender.split("<")[0].trim(),
          url: `newsletter://writer@substack.com/${Date.now()}`,
          pubDate: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          feedTitle: sender.split("<")[0].trim(),
          feedIcon: "https://www.google.com/s2/favicons?sz=64&domain=substack.com",
          isRead: false,
          isBookmarked: false,
        };

        safeStorage.setItem("frontpage_guest_cached_items", JSON.stringify([newItem, ...cachedItems]));
      }
    } catch (err: any) {
      showToast(err.message || "Failed to simulate newsletter delivery", "error");
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-surface border border-border rounded-lg shadow-lg p-6 flex flex-col gap-6 relative max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sim-modal-title"
      >
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 text-text-tertiary hover:text-text-primary"
          aria-label="Close simulator modal"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 id="sim-modal-title" className="text-lg font-bold font-serif flex items-center gap-2">
          <Mail className="w-5 h-5 text-accent" aria-hidden="true" /> Inbound Newsletter Webhook Simulator
        </h2>

        {/* Info panel */}
        <div className="bg-bg-secondary border border-border rounded p-4 flex flex-col gap-2">
          <div className="text-xs font-semibold text-text-secondary">Your Unique Ingest Address:</div>
          <div className="flex items-center gap-2">
            <code className="text-xs bg-bg-tertiary border border-border px-3 py-1.5 rounded flex-1 truncate text-accent font-mono select-all">
              {mockEmailAddress}
            </code>
            <button
              onClick={handleCopyEmail}
              className="p-2 bg-surface hover:bg-bg-tertiary border border-border rounded text-text-secondary transition-colors"
              title="Copy to clipboard"
            >
              {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-text-tertiary leading-relaxed">
            In production, sending newsletters directly to this email address routes them straight to your feeds list, automatically organizing under category "Newsletters".
          </p>
        </div>

        {successMsg && (
          <div className="bg-success/10 border border-success/20 text-success text-xs p-4 rounded flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Success</p>
              <p className="mt-0.5">{successMsg}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-2 text-accent font-semibold hover:underline"
              >
                Reload workspace to view newsletters
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSimulateSend} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="sim-template" className="text-xs font-semibold text-text-secondary">Choose Template</label>
              <select
                id="sim-template"
                autoFocus
                onChange={handleTemplateChange}
                className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <option value="substack">Substack Tech Essay</option>
                <option value="tldr">TLDR Daily Tech Digest</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="sim-sender" className="text-xs font-semibold text-text-secondary">Sender (From Header)</label>
              <input
                id="sim-sender"
                type="text"
                required
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="sim-subject" className="text-xs font-semibold text-text-secondary">Subject (Email Topic)</label>
            <input
              id="sim-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="border border-border rounded px-3 py-1.5 text-xs bg-bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="sim-body" className="text-xs font-semibold text-text-secondary">Email HTML Body Content</label>
            <textarea
              id="sim-body"
              rows={8}
              required
              value={htmlBody}
              onChange={(e) => setHtmlBody(e.target.value)}
              className="border border-border rounded px-3 py-2 text-xs bg-bg-primary font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-accent resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-border rounded text-xs hover:bg-bg-tertiary"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> {sending ? "Delivering..." : "Deliver simulated email"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
