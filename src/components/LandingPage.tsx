"use client";

import React, { useState, useEffect } from "react";
import { useApp } from "@/context/AppContext";
import { authClient } from "@/lib/auth-client";
import { 
  Mail, 
  BookOpen, 
  ChevronRight, 
  Check, 
  Play, 
  LayoutGrid, 
  Cpu,
  Fingerprint,
  TrendingUp,
  Newspaper
} from "lucide-react";

interface MockArticle {
  id: string;
  title: string;
  feed: string;
  time: string;
  content: string;
  summary: string;
  tags: string[];
}

const MOCK_ARTICLES: MockArticle[] = [
  {
    id: "1",
    feed: "The Slow Web Journal",
    title: "Quiet Interfaces: The Design of Focus",
    time: "2h ago",
    content: "Modern software design is obsessed with engagement loops, badges, and push notifications. But what about focus? A quiet interface doesn't scream for your attention; it stands back, offering structured margins, readable typography, and silent spaces. When we design for readers, we must design for comprehension first, not distraction.",
    summary: "Quiet interfaces prioritize user focus and reading comprehension over modern engagement metrics and notification badges.",
    tags: ["Design", "Productivity", "Minimalism"]
  },
  {
    id: "2",
    feed: "Engineering Ledger",
    title: "Under the Hood: Next.js 16 compile times",
    time: "5h ago",
    content: "The latest release of Next.js introduces a brand new Turbopack engine compiled in Rust, cutting HMR times by over 40%. Additionally, React 19's server components standard eliminates the need for redundant hydration layers, creating smaller initial payloads and preventing layout flashes during rendering.",
    summary: "Next.js 16 leverages a Rust-based Turbopack engine and React 19 server components to optimize compiler speeds and minimize bundle sizes.",
    tags: ["NextJS", "React", "Rust"]
  },
  {
    id: "3",
    feed: "Chronicle Digests",
    title: "Why RSS is experiencing a massive rebirth",
    time: "1d ago",
    content: "Algorithmic social timelines have left readers feeling exhausted. The curated chronologies of RSS feeds and email newsletters are reclaiming their role. A feed reader is a personal choice: you choose the sources, you manage the filters, and you read without an algorithm deciding what is important to you.",
    summary: "As algorithmic timelines induce user exhaustion, chronological RSS feeds and email newsletters are making a comeback as self-curated reading spaces.",
    tags: ["RSS", "Newsletters", "IndieWeb"]
  }
];

export function LandingPage() {
  const { setGuestMode, showToast, preferences, updatePreferences } = useApp();
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateResolvedTheme = () => {
      const isDark = document.documentElement.classList.contains("dark");
      setResolvedTheme(isDark ? "dark" : "light");
    };
    
    updateResolvedTheme();
    
    const observer = new MutationObserver(updateResolvedTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"]
    });
    
    return () => observer.disconnect();
  }, []);
  interface ThemeParticle {
    id: number;
    angle: number;
    distance: number;
    size: number;
    type: "ink" | "spark";
  }

  const [particles, setParticles] = useState<ThemeParticle[]>([]);

  const triggerThemeBurst = (toTheme: "light" | "dark") => {
    const newParticles = Array.from({ length: 8 }).map((_, i) => ({
      id: Date.now() + i,
      angle: (i * 45) + (Math.random() * 20 - 10),
      distance: 25 + Math.random() * 30,
      size: 4 + Math.random() * 6,
      type: toTheme === "light" ? ("ink" as const) : ("spark" as const),
    }));
    setParticles(newParticles);
    
    setTimeout(() => {
      setParticles([]);
    }, 800);
  };

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Close auth modal on Escape keypress
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowAuthModal(false);
        setError(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Tabbed playground controls
  const [activeTab, setActiveTab] = useState<"reader" | "newsletters" | "ai">("reader");
  
  // Interactive demo states
  const [selectedDemoId, setSelectedDemoId] = useState("1");
  const [demoFontSize, setDemoFontSize] = useState<"sm" | "md" | "lg">("md");
  const [demoTheme, setDemoTheme] = useState<"dark" | "light">("light");
  
  // AI summary simulation
  const [aiTyping, setAiTyping] = useState(false);
  const [aiResultText, setAiResultText] = useState("");
  const [aiRunning, setAiRunning] = useState(false);

  const selectedDemoArticle = MOCK_ARTICLES.find(a => a.id === selectedDemoId) || MOCK_ARTICLES[0];

  // Dynamic Scrollbar control
  useEffect(() => {
    if (typeof window === "undefined") return;
    
    const htmlEl = window.document.documentElement;
    const bodyEl = window.document.body;

    htmlEl.style.overflowY = "auto";
    htmlEl.style.overflowX = "hidden";
    bodyEl.style.overflowY = "auto";
    bodyEl.style.overflowX = "hidden";

    return () => {
      htmlEl.style.overflow = "hidden";
      bodyEl.style.overflow = "hidden";
    };
  }, []);

  const handleSimulateAI = () => {
    if (aiRunning) return;
    setAiRunning(true);
    setAiTyping(true);
    setAiResultText("");
    let index = 0;
    const targetText = selectedDemoArticle.summary;

    const interval = setInterval(() => {
      if (index < targetText.length) {
        setAiResultText((prev) => prev + targetText.charAt(index));
        index++;
      } else {
        setAiTyping(false);
        clearInterval(interval);
      }
    }, 15);
  };

  useEffect(() => {
    setAiRunning(false);
    setAiTyping(false);
    setAiResultText("");
  }, [selectedDemoId]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (authMode === "signup") {
        const { error: signUpError } = await authClient.signUp.email({
          email,
          password,
          name,
          callbackURL: window.location.origin,
        });
        if (signUpError) throw new Error(signUpError.message || "Failed to sign up");
      } else {
        const { error: signInError } = await authClient.signIn.email({
          email,
          password,
          callbackURL: window.location.origin,
        });
        if (signInError) throw new Error(signInError.message || "Failed to sign in");
      }
      
      window.location.reload();
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <div className="flex flex-col min-h-screen bg-bg-primary text-text-primary relative overflow-x-hidden theme-transition">
      


      {/* Newspaper Top Bar Header */}
      <header className="border-b border-border bg-bg-secondary/40 backdrop-blur-xs w-full relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center flex-shrink-0 select-none">
            <span className="font-serif text-lg font-bold text-accent">አዋሽ</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-6">
            {/* Creative Vintage Theme Toggle Lever */}
            <div 
              onClick={() => {
                const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
                updatePreferences({ theme: nextTheme });
                triggerThemeBurst(nextTheme);
              }}
              className="flex items-center gap-2 px-2.5 py-1 border border-border/85 bg-bg-secondary/60 rounded-full cursor-pointer hover:border-accent hover:shadow-xs transition-all duration-300 select-none group relative overflow-hidden mr-1 sm:mr-2"
              title="Toggle Theme: ፀሐይ (Light) / ጨረቃ (Dark)"
            >
              {/* Soft decorative vintage metal background */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-accent/3 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              {/* Ink drop / star burst particles */}
              {particles.map((p) => {
                const rad = (p.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * p.distance;
                const ty = Math.sin(rad) * p.distance;
                return (
                  <span
                    key={p.id}
                    style={{
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      backgroundColor: p.type === "ink" ? "var(--color-text-primary)" : "var(--color-accent)",
                      "--tx": `calc(-50% + ${tx}px)`,
                      "--ty": `calc(-50% + ${ty}px)`,
                      boxShadow: p.type === "spark" ? "0 0 8px var(--color-accent)" : "none",
                    } as React.CSSProperties}
                    className="absolute left-1/2 top-1/2 rounded-full pointer-events-none z-30 animate-particle-burst"
                  />
                );
              })}

              {/* Light / Tsehay Label */}
              <span className={`font-serif text-[10px] tracking-wide transition-all duration-300 ${
                resolvedTheme !== "dark" 
                  ? "text-accent font-semibold scale-105" 
                  : "text-text-secondary opacity-60"
              }`}>
                ፀሐይ
              </span>

              {/* Vintage Mechanical Slider Track */}
              <div className="w-9 h-3.5 bg-bg-tertiary rounded-full border border-border/80 p-0.5 relative transition-colors duration-300">
                <div 
                  className={`absolute top-[1.5px] w-2.5 h-2.5 rounded-full bg-accent border border-accent/80 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    resolvedTheme === "dark" 
                      ? "left-[22px] rotate-180 shadow-[0_0_8px_var(--color-accent)]" 
                      : "left-[2px] shadow-xs"
                  }`}
                >
                  {/* Vintage dial notch */}
                  <div className="w-[1px] h-1.5 bg-bg-primary mx-auto my-px opacity-60" />
                </div>
              </div>

              {/* Dark / Chereqa Label */}
              <span className={`font-serif text-[10px] tracking-wide transition-all duration-300 ${
                resolvedTheme === "dark" 
                  ? "text-accent font-semibold scale-105" 
                  : "text-text-secondary opacity-60"
              }`}>
                ጨረቃ
              </span>
            </div>

            <button
              onClick={() => {
                setAuthMode("signin");
                setShowAuthModal(true);
              }}
              className="text-[10px] sm:text-xs uppercase tracking-wider font-bold hover:text-accent transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setAuthMode("signup");
                setShowAuthModal(true);
              }}
              className="px-2.5 py-1.5 sm:px-4 sm:py-2 text-[10px] sm:text-xs uppercase tracking-wider font-bold border border-text-primary hover:bg-text-primary hover:text-bg-primary transition-all active:scale-[0.98]"
            >
              Subscribe
            </button>
          </div>
        </div>
      </header>

      {/* Main Newspaper Layout */}
      <main className="max-w-7xl mx-auto w-full px-6 md:px-8 py-10 flex flex-col gap-8 relative z-10">
        
        {/* Print Masthead Block */}
        <div className="border-t-4 border-b-4 border-text-primary border-double py-6 text-center select-none relative z-20">
          <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider text-text-secondary px-2">
            <div>VOL. I — NO. IV</div>
            <div className="hidden md:block">FIDEL TOOLS PRINT EDITION</div>
            <div>{formattedDate.toUpperCase()}</div>
          </div>

          <h1 className="font-serif text-6xl md:text-8xl font-black tracking-tight text-center my-6 flex flex-col md:flex-row items-center justify-center gap-2 md:gap-6 select-none">
            <span className="text-accent">አዋሽ</span>
            <span className="hidden md:inline text-text-secondary/30 font-light font-sans text-5xl">|</span>
            <span className="text-text-primary tracking-tight font-serif italic">Awash</span>
          </h1>

          <div className="border-t border-border pt-4 text-xs font-serif italic text-text-secondary">
            "ሁሉም ፍሰቶች፣ አንድ ተፋሰስ · Every stream, one basin."
          </div>
        </div>

        {/* Newspaper Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-border pb-12 relative overflow-visible">

          {/* Left Column: Manifesto (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6 lg:pr-8 lg:border-r border-border relative z-10 overflow-visible">
            <div className="text-xs font-bold text-accent uppercase tracking-wider">EDITORIAL COMMENTARY</div>
            
            <h2 className="font-serif text-2xl md:text-3xl font-bold leading-tight">
              A slow web manifesto: Returning to curated reading time.
            </h2>
            
            <p className="font-serif text-sm leading-relaxed text-text-secondary">
              <span className="float-left text-5xl font-black font-serif mr-2 mt-1 line-height-none text-text-primary">T</span>
              he modern web is broken. Algorithmic timelines are deliberately engineered to trigger constant cognitive load and micro-outrage. They optimize for scroll velocity. We choose a different philosophy.
            </p>

            <p className="font-serif text-sm leading-relaxed text-text-secondary">
              Awash parses raw RSS, Atom, and Substack newsletters into unified plain text. All scripts, inline tracking pixels, and sticky headers are stripped before layout injection. Your data and private AI keys stay in your browser. No middleman.
            </p>

            {/* Vintage Subscription Tickets */}
            <div className="border border-border p-4 bg-bg-secondary/40 rounded flex flex-col gap-4 mt-2">
              <div className="text-xs font-bold uppercase tracking-wider">CHOOSE ACCESS METHOD</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setGuestMode(true);
                    window.location.reload();
                  }}
                  className="p-3 border border-dashed border-text-secondary hover:border-text-primary text-xs font-bold uppercase tracking-wider transition-all flex flex-col items-center justify-center gap-1 active:scale-[0.98]"
                >
                  <Play className="w-4 h-4 text-accent fill-accent" />
                  <span>Enter as Guest</span>
                </button>
                <button
                  onClick={() => {
                    setAuthMode("signup");
                    setShowAuthModal(true);
                  }}
                  className="p-3 bg-text-primary text-bg-primary hover:bg-accent hover:text-white text-xs font-bold uppercase tracking-wider transition-all flex flex-col items-center justify-center gap-1 active:scale-[0.98]"
                >
                  <Newspaper className="w-4 h-4" />
                  <span>Register Feed</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Press Simulator (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-6 lg:pl-4 relative overflow-visible">
            <div className="flex items-center justify-between relative z-20">
              <div className="text-xs font-bold text-accent uppercase tracking-wider">THE PRESS IN ACTION</div>
              
              {/* Tab Selector */}
              <div className="flex gap-4">
                <button
                  onClick={() => setActiveTab("reader")}
                  className={`text-xs uppercase font-bold tracking-wider pb-1 transition-all border-b-2 ${
                    activeTab === "reader" ? "border-accent text-accent" : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Reader
                </button>
                <button
                  onClick={() => setActiveTab("newsletters")}
                  className={`text-xs uppercase font-bold tracking-wider pb-1 transition-all border-b-2 ${
                    activeTab === "newsletters" ? "border-accent text-accent" : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Newsletters
                </button>
                <button
                  onClick={() => setActiveTab("ai")}
                  className={`text-xs uppercase font-bold tracking-wider pb-1 transition-all border-b-2 ${
                    activeTab === "ai" ? "border-accent text-accent" : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Local AI
                </button>
              </div>
            </div>



            <div className="relative w-full h-[400px] overflow-visible">
              {/* Awash Basin Tributaries — dark mode only */}
              <div className="absolute inset-0 pointer-events-none hidden dark:block z-0 overflow-visible">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 800 400" preserveAspectRatio="none" fill="none">
                  {/* Static trace lines with 45/90 degree bends starting from viewport edge */}
                  {/* From top */}
                  <path d="M 120 -2000 L 120 -80 L 250 -30 L 250 0" stroke="var(--color-accent)" strokeWidth="1.5" strokeOpacity="0.22" />
                  <path d="M 550 -2000 L 550 0" stroke="var(--color-accent)" strokeWidth="1.5" strokeOpacity="0.22" />
                  <path d="M 780 -2000 L 780 -80 L 680 -30 L 680 0" stroke="var(--color-accent)" strokeWidth="1.5" strokeOpacity="0.22" />

                  {/* From left */}
                  <path d="M -2000 50 L -70 50 L -30 100 L 0 100" stroke="var(--color-accent)" strokeWidth="1.5" strokeOpacity="0.22" />
                  <path d="M -2000 200 L 0 200" stroke="var(--color-accent)" strokeWidth="2.5" strokeOpacity="0.28" />
                  <path d="M -2000 350 L -70 350 L -30 300 L 0 300" stroke="var(--color-accent)" strokeWidth="1.5" strokeOpacity="0.22" />

                  {/* From right */}
                  <path d="M 2000 100 L 870 100 L 830 150 L 800 150" stroke="var(--color-accent)" strokeWidth="1.5" strokeOpacity="0.22" />
                  <path d="M 2000 330 L 870 330 L 830 280 L 800 280" stroke="var(--color-accent)" strokeWidth="1.5" strokeOpacity="0.22" />

                  {/* From bottom */}
                  <path d="M 180 2000 L 180 480 L 300 440 L 300 400" stroke="var(--color-accent)" strokeWidth="1.5" strokeOpacity="0.22" />
                  <path d="M 720 2000 L 720 480 L 600 440 L 600 400" stroke="var(--color-accent)" strokeWidth="1.5" strokeOpacity="0.22" />

                  {/* Flowing data packets */}
                  <path d="M 120 -2000 L 120 -80 L 250 -30 L 250 0" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="2.5" strokeDasharray="20 180" className="animate-data-packet-fast" />
                  <path d="M 550 -2000 L 550 0" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="2.5" strokeDasharray="20 180" className="animate-data-packet" />
                  <path d="M 780 -2000 L 780 -80 L 680 -30 L 680 0" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="2.5" strokeDasharray="30 270" className="animate-data-packet-slow" />

                  <path d="M -2000 50 L -70 50 L -30 100 L 0 100" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="2.5" strokeDasharray="20 180" className="animate-data-packet" />
                  <path d="M -2000 200 L 0 200" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="4" strokeDasharray="30 270" className="animate-data-packet-fast" />
                  <path d="M -2000 350 L -70 350 L -30 300 L 0 300" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="2.5" strokeDasharray="20 180" className="animate-data-packet-delay" />

                  <path d="M 2000 100 L 870 100 L 830 150 L 800 150" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="2.5" strokeDasharray="30 270" className="animate-data-packet-slow" />
                  <path d="M 2000 330 L 870 330 L 830 280 L 800 280" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="2.5" strokeDasharray="20 180" className="animate-data-packet" />

                  <path d="M 180 2000 L 180 480 L 300 440 L 300 400" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="3" strokeDasharray="20 180" className="animate-data-packet-delay" />
                  <path d="M 720 2000 L 720 480 L 600 440 L 600 400" stroke="var(--color-accent)" strokeOpacity="0.85" strokeWidth="3" strokeDasharray="30 270" className="animate-data-packet" />
                </svg>

                {/* Feed Source Labels */}
                {/* Top labels */}
                <span className="absolute font-mono text-[9px] tracking-[0.15em] uppercase text-accent opacity-70" style={{ left: '31.25%', top: '-24px', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>Hacker News</span>
                <span className="absolute font-mono text-[9px] tracking-[0.15em] uppercase text-accent opacity-70" style={{ left: '68.75%', top: '-24px', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>Substack</span>
                <span className="absolute font-mono text-[9px] tracking-[0.15em] uppercase text-accent opacity-70" style={{ left: '85.0%', top: '-24px', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>The Verge</span>

                {/* Left labels */}
                <span className="absolute font-mono text-[9px] tracking-[0.15em] uppercase text-accent opacity-70" style={{ left: '-32px', top: '100px', transform: 'translate(-50%, -50%) rotate(-90deg)', transformOrigin: 'center center', whiteSpace: 'nowrap' }}>TechCrunch</span>
                <span className="absolute font-mono text-[10px] tracking-[0.2em] uppercase text-accent opacity-90 font-semibold" style={{ left: '-32px', top: '200px', transform: 'translate(-50%, -50%) rotate(-90deg)', transformOrigin: 'center center', whiteSpace: 'nowrap' }}>RSS · Atom</span>
                <span className="absolute font-mono text-[9px] tracking-[0.15em] uppercase text-accent opacity-70" style={{ left: '-32px', top: '300px', transform: 'translate(-50%, -50%) rotate(-90deg)', transformOrigin: 'center center', whiteSpace: 'nowrap' }}>Lobste.rs</span>

                {/* Right labels */}
                <span className="absolute font-mono text-[9px] tracking-[0.15em] uppercase text-accent opacity-70" style={{ right: '-32px', top: '150px', transform: 'translate(50%, -50%) rotate(90deg)', transformOrigin: 'center center', whiteSpace: 'nowrap' }}>Stratechery</span>
                <span className="absolute font-mono text-[9px] tracking-[0.15em] uppercase text-accent opacity-70" style={{ right: '-32px', top: '280px', transform: 'translate(50%, -50%) rotate(90deg)', transformOrigin: 'center center', whiteSpace: 'nowrap' }}>Newsletters</span>

                {/* Bottom labels */}
                <span className="absolute font-mono text-[9px] tracking-[0.15em] uppercase text-accent opacity-70" style={{ left: '37.5%', bottom: '-22px', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>Ghost Blog</span>
                <span className="absolute font-mono text-[9px] tracking-[0.15em] uppercase text-accent opacity-70" style={{ left: '75.0%', bottom: '-22px', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>Newsletters</span>
              </div>

              <div className="border rounded overflow-hidden flex flex-col h-full bg-bg-secondary/20 relative z-10 animate-press-border-pulse">
              
              {/* Top simulation window chrome */}
              <div className="px-4 py-2.5 border-b border-border bg-bg-secondary flex items-center justify-between text-xs text-text-secondary">
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-border"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-border"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-border"></span>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-widest">AWASH PRESS ENGINE</span>
                <div className="flex items-center gap-2 border border-border rounded p-0.5 bg-bg-primary">
                  <button
                    onClick={() => setDemoTheme("light")}
                    className={`px-2 py-0.5 rounded text-[9px] font-bold ${demoTheme === "light" ? "bg-bg-tertiary text-accent" : "text-text-secondary"}`}
                  >
                    Light
                  </button>
                  <button
                    onClick={() => setDemoTheme("dark")}
                    className={`px-2 py-0.5 rounded text-[9px] font-bold ${demoTheme === "dark" ? "bg-bg-tertiary text-accent" : "text-text-secondary"}`}
                  >
                    Dark
                  </button>
                </div>
              </div>

              {/* Simulation body */}
              <div className={`flex-1 flex overflow-hidden ${demoTheme === "light" ? "bg-[#fdfcfb] text-[#1c1917]" : "bg-[#0c0a09] text-[#f5f4f0]"}`}>
                
                {activeTab === "reader" && (
                  <div className="flex-1 flex divide-x divide-border/40 overflow-hidden">
                    {/* Left article list */}
                    <div className="w-[180px] sm:w-[220px] flex flex-col overflow-y-auto flex-shrink-0 bg-bg-secondary/10">
                      {MOCK_ARTICLES.map((art) => (
                        <button
                          key={art.id}
                          onClick={() => setSelectedDemoId(art.id)}
                          className={`p-3 text-left border-b border-border/40 text-xs flex flex-col gap-1 transition-colors ${
                            selectedDemoId === art.id ? "bg-accent/5 text-accent" : "hover:bg-bg-secondary/30"
                          }`}
                        >
                          <span className="text-[9px] opacity-70 font-semibold uppercase tracking-wider">{art.feed}</span>
                          <span className="font-serif font-bold text-[11px] line-clamp-1">{art.title}</span>
                          <p className="text-[10px] opacity-60 line-clamp-2 leading-relaxed">{art.content}</p>
                        </button>
                      ))}
                    </div>

                    {/* Right reader viewport */}
                    <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
                      <div className="flex items-center justify-between border-b border-border/20 pb-2">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-accent">{selectedDemoArticle.feed}</span>
                        {/* Font sizes */}
                        <div className="flex gap-1">
                          <button
                            onClick={() => setDemoFontSize("sm")}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${demoFontSize === "sm" ? "bg-accent/10 text-accent" : "opacity-60"}`}
                          >
                            Sm
                          </button>
                          <button
                            onClick={() => setDemoFontSize("md")}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${demoFontSize === "md" ? "bg-accent/10 text-accent" : "opacity-60"}`}
                          >
                            Md
                          </button>
                          <button
                            onClick={() => setDemoFontSize("lg")}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${demoFontSize === "lg" ? "bg-accent/10 text-accent" : "opacity-60"}`}
                          >
                            Lg
                          </button>
                        </div>
                      </div>

                      <h3 className="font-serif text-base font-bold leading-tight">{selectedDemoArticle.title}</h3>
                      <p className={`font-serif leading-relaxed opacity-85 ${
                        demoFontSize === "sm" ? "text-xs" : demoFontSize === "lg" ? "text-sm" : "text-[13px]"
                      }`}>
                        {selectedDemoArticle.content}
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === "newsletters" && (
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border/40 overflow-hidden">
                    {/* Left: Input Email with tracking code */}
                    <div className="p-4 flex flex-col gap-2 justify-center overflow-hidden">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-text-secondary">Inbound newsletter markup</div>
                      <div className="flex-1 bg-bg-secondary/30 rounded p-2.5 font-mono text-[9px] text-red-500 overflow-y-auto leading-relaxed border border-border/40">
                        <div>{"<div style='padding: 20px;'>"}</div>
                        <div className="opacity-40">{"  <!-- Header Ads -->"}</div>
                        <div className="opacity-70">{"  <div>Ad Banner</div>"}</div>
                        <div className="text-accent">{"  <h1>Philosophy of Design</h1>"}</div>
                        <div className="text-red-500 font-bold">{"  <img src='https://tracker.com/pixel.gif?u=123' />"}</div>
                        <div className="opacity-40">{"  <!-- Footer Unsubscribe -->"}</div>
                        <div className="text-red-400">{"  <p>To stop click <a href='https://uns.com/1'>unsub</a>.</p>"}</div>
                        <div>{"</div>"}</div>
                      </div>
                    </div>

                    {/* Right: Sanitized output */}
                    <div className="p-4 flex flex-col gap-2 justify-center overflow-hidden">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-text-secondary flex justify-between">
                        <span>Sanitized output result</span>
                        <span className="text-success font-semibold flex items-center gap-1">
                          <Check className="w-3 h-3" /> Parser Cleaned
                        </span>
                      </div>
                      <div className="flex-1 bg-bg-secondary/15 rounded p-3.5 font-serif text-[11px] overflow-y-auto border border-border/40 flex flex-col gap-2">
                        <div className="font-bold border-b border-border/10 pb-1.5">Philosophy of Design</div>
                        <p className="leading-relaxed opacity-80">
                          In an era dominated by notifications, minimal software interface design should respect reader attention spans.
                        </p>
                        <div className="mt-auto border-t border-border/10 pt-1.5 flex flex-col gap-0.5 text-[8px] font-mono text-text-tertiary">
                          <div>✓ Stripped: 1 tracking pixel</div>
                          <div>✓ Removed: 1 unsubscribe footer</div>
                          <div>✓ Cleaned: 1 advertisement banner</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "ai" && (
                  <div className="flex-1 flex flex-col p-5 gap-4 justify-center max-w-md mx-auto w-full">
                    <div className="flex flex-col gap-1">
                      <div className="text-[9px] font-bold tracking-widest text-text-secondary uppercase">Private Local model suggestion</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button className="px-2.5 py-1.5 bg-bg-secondary/40 border border-border rounded text-left flex flex-col text-[9px]">
                          <span className="font-bold">OpenAI</span>
                          <span className="opacity-70 text-[8px]">gpt-4o-mini</span>
                        </button>
                        <button className="px-2.5 py-1.5 bg-bg-secondary/40 border border-border rounded text-left flex flex-col text-[9px]">
                          <span className="font-bold">Anthropic</span>
                          <span className="opacity-70 text-[8px]">claude-3-haiku</span>
                        </button>
                        <button className="px-2.5 py-1.5 bg-bg-secondary/40 border border-border rounded text-left flex flex-col text-[9px]">
                          <span className="font-bold">Gemini</span>
                          <span className="opacity-70 text-[8px]">1.5-flash</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        onClick={handleSimulateAI}
                        disabled={aiRunning}
                        className="w-full py-2 bg-accent hover:bg-accent-hover text-white text-[10px] uppercase tracking-wider font-bold rounded flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <Cpu className="w-3.5 h-3.5" /> {aiRunning ? "AI analyzing..." : "Run Local Summarizer"}
                      </button>

                      {aiResultText && (
                        <div className="bg-bg-secondary/30 border border-border rounded p-3 font-mono text-[9px] leading-relaxed">
                          <div className="font-bold text-accent mb-1 flex items-center gap-1">
                            <Cpu className="w-3 h-3" /> Output summary:
                          </div>
                          <p>{aiResultText}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
      </div>

        {/* Feature Specs: Minimalist Grid Layout */}
        <section className="py-12 border-b border-border relative z-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col gap-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-2">
                <Cpu className="w-4 h-4" /> 01 / Bring Your Own Key
              </div>
              <p className="text-xs text-text-secondary font-serif leading-relaxed">
                Connect your workspace directly to OpenAI, Anthropic, Gemini, or a local Ollama server. Keys are saved strictly inside your browser's local storage and are never transmitted to outside servers.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-2">
                <Fingerprint className="w-4 h-4" /> 02 / DOM-Level Sanitizer
              </div>
              <p className="text-xs text-text-secondary font-serif leading-relaxed">
                All feeds run through a strict XML DOM parser to delete iframe nodes, cookies, cross-origin script handlers, inline stylesheet overrides, and tracking parameters.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> 03 / Offline Synchronization
              </div>
              <p className="text-xs text-text-secondary font-serif leading-relaxed">
                Actions are queued locally when network connectivity drops. Read state updates and bookmarks sync sequentially when reconnecting to prevent transaction collisions.
              </p>
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-[10px] uppercase tracking-wider text-text-secondary bg-bg-secondary w-full relative z-20">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          © {new Date().getFullYear()} Awash Publication. Developed to specifications.
        </div>
      </footer>

      {/* Auth Modal overlay */}
      {showAuthModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          onClick={() => {
            setShowAuthModal(false);
            setError(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface border border-text-primary rounded-lg shadow-xl p-8 flex flex-col gap-6 relative animate-slide-in text-text-primary"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
          >
            <button
              onClick={() => {
                setShowAuthModal(false);
                setError(null);
              }}
              className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1 rounded hover:bg-bg-tertiary transition-colors"
              aria-label="Close dialog"
            >
              ✕
            </button>
            <h2 id="auth-modal-title" className="text-xl font-bold tracking-tight text-center font-serif">
              {authMode === "signin" ? "Sign In to Awash" : "Create Account"}
            </h2>
            {error && (
              <div className="bg-error/10 border border-error/20 text-error text-xs p-3 rounded">
                {error}
              </div>
            )}
            <form onSubmit={handleAuth} className="flex flex-col gap-4">
              {authMode === "signup" && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="auth-name" className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Eleanor Vance"
                    className="border border-border rounded px-3 py-2 text-xs bg-bg-primary focus:outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent text-text-primary"
                  />
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-email" className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoFocus={authMode === "signin"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="border border-border rounded px-3 py-2 text-xs bg-bg-primary focus:outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent text-text-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-password" className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="border border-border rounded px-3 py-2 text-xs bg-bg-primary focus:outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent text-text-primary"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-text-primary text-bg-primary hover:bg-accent hover:text-white rounded text-xs font-bold mt-2 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? "Please wait..." : authMode === "signin" ? "Sign In" : "Sign Up"}
              </button>
            </form>
            <div className="text-center text-xs text-text-secondary border-t border-border pt-4">
              {authMode === "signin" ? (
                <>
                  New to Awash?{" "}
                  <button
                    onClick={() => {
                      setAuthMode("signup");
                      setError(null);
                    }}
                    className="text-accent hover:underline font-semibold"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    onClick={() => {
                      setAuthMode("signin");
                      setError(null);
                    }}
                    className="text-accent hover:underline font-semibold"
                  >
                    Sign in instead
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
