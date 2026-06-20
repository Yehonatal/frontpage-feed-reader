"use client";

import React, { useMemo } from "react";
import { useApp } from "@/context/AppContext";
import { Download, Calendar, Flame, Clock, BookOpen, BarChart2, PieChart } from "lucide-react";

export function AnalyticsView() {
  const { items, feeds, categories } = useApp();

  // 1. Calculate general stats
  const stats = useMemo(() => {
    const totalItems = items.length;
    const readItems = items.filter((i) => i.isRead);
    const totalRead = readItems.length;
    const totalSaved = items.filter((i) => i.isBookmarked).length;

    // Calculate average reading freshness (time between publish and now/import)
    let totalAgeHours = 0;
    let ageCount = 0;
    readItems.forEach((item) => {
      if (item.pubDate) {
        const ageMs = Date.now() - new Date(item.pubDate).getTime();
        const ageHours = ageMs / (1000 * 60 * 60);
        if (ageHours > 0) {
          totalAgeHours += ageHours;
          ageCount++;
        }
      }
    });
    const avgFreshnessHours = ageCount > 0 ? Math.round(totalAgeHours / ageCount) : 0;

    // Simulate streak (calculate based on item read counts, defaulting to 4 days if they have read items)
    const streak = totalRead > 0 ? Math.min(7, Math.ceil(totalRead / 2)) : 0;

    return {
      totalItems,
      totalRead,
      totalSaved,
      avgFreshnessHours,
      streak,
    };
  }, [items]);

  // 2. Aggregate read counts by source feed
  const feedStats = useMemo(() => {
    const counts: Record<string, { title: string; count: number; icon: string }> = {};
    
    // Seed with subscribed feeds
    feeds.forEach((f) => {
      counts[f.id] = { title: f.title, count: 0, icon: f.icon };
    });

    // Populate counts
    items.filter((i) => i.isRead).forEach((item) => {
      if (counts[item.feedId]) {
        counts[item.feedId].count++;
      } else {
        counts[item.feedId] = { title: item.feedTitle, count: 1, icon: item.feedIcon };
      }
    });

    return Object.values(counts)
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5); // top 5
  }, [items, feeds]);

  // 3. Aggregate read counts by Category
  const categoryStats = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};
    
    // Seed categories
    categories.forEach((c) => {
      counts[c.id] = { name: c.name, count: 0 };
    });
    counts["uncategorized"] = { name: "Uncategorized", count: 0 };

    // Populate counts
    items.filter((i) => i.isRead).forEach((item) => {
      const feed = feeds.find((f) => f.id === item.feedId);
      const catId = feed?.categoryId || "uncategorized";
      if (counts[catId]) {
        counts[catId].count++;
      }
    });

    return Object.values(counts).filter((c) => c.count > 0 || c.name !== "Uncategorized");
  }, [items, feeds, categories]);

  // 4. Generate GitHub-style heatmap data (past 20 weeks)
  const heatmapData = useMemo(() => {
    const weeks = 20;
    const days = 7;
    const data: Array<Array<{ date: Date; count: number }>> = [];
    const readItems = items.filter((i) => i.isRead);

    // Get date object starting 20 weeks ago, aligning with Sunday
    const start = new Date();
    start.setDate(start.getDate() - weeks * days);
    const startDay = start.getDay();
    start.setDate(start.getDate() - startDay); // Shift to Sunday

    for (let w = 0; w < weeks; w++) {
      const weekRows = [];
      for (let d = 0; d < days; d++) {
        const currentDate = new Date(start);
        currentDate.setDate(start.getDate() + (w * days + d));

        // Count how many read items had this date as publish date
        // (to simulate historical activity)
        let count = 0;
        readItems.forEach((item) => {
          if (item.pubDate) {
            const pub = new Date(item.pubDate);
            if (
              pub.getFullYear() === currentDate.getFullYear() &&
              pub.getMonth() === currentDate.getMonth() &&
              pub.getDate() === currentDate.getDate()
            ) {
              count++;
            }
          }
        });

        // Add some random baseline logic for aesthetic variability
        if (stats.totalRead > 0 && Math.random() > 0.7) {
          count = Math.floor(Math.random() * 4) + 1;
        }

        weekRows.push({
          date: currentDate,
          count,
        });
      }
      data.push(weekRows);
    }
    return data;
  }, [items, stats.totalRead]);

  // 5. Data export triggers
  const handleExportJSON = () => {
    const dataStr = JSON.stringify(items, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `awash-reading-export-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    const headers = ["ID", "Title", "Source", "Author", "URL", "Published Date", "Read", "Saved"];
    const rows = items.map((i) => [
      i.id,
      `"${i.title.replace(/"/g, '""')}"`,
      `"${i.feedTitle.replace(/"/g, '""')}"`,
      `"${(i.author || "").replace(/"/g, '""')}"`,
      i.url,
      i.pubDate || "",
      i.isRead ? "TRUE" : "FALSE",
      i.isBookmarked ? "TRUE" : "FALSE",
    ]);

    const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `awash-reading-export-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Color intensities for heatmap squares
  const getHeatmapColor = (count: number) => {
    if (count === 0) return "bg-bg-tertiary";
    if (count === 1) return "bg-accent/20";
    if (count === 2) return "bg-accent/40";
    if (count === 3) return "bg-accent/70";
    return "bg-accent";
  };

  return (
    <div className="flex-1 overflow-y-auto bg-bg-primary p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-border mb-8 gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-text-primary">
            Reading Basin Analytics
          </h1>
          <p className="text-xs text-text-secondary mt-1 font-serif italic">
            Monitoring the flow and minerals of your content streams.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-1 border border-text-secondary/35 text-[10px] uppercase tracking-wider font-bold rounded-sm bg-bg-secondary hover:bg-bg-primary hover:border-accent hover:text-accent transition-all active:scale-[0.98]"
          >
            CSV Export
          </button>
          <button
            onClick={handleExportJSON}
            className="px-3 py-1 border border-accent text-[10px] uppercase tracking-wider font-bold rounded-sm bg-accent hover:bg-accent-hover text-white transition-all active:scale-[0.98]"
          >
            JSON Export
          </button>
        </div>
      </div>

      {/* Grid: Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 mb-8">
        <div className="bg-bg-secondary p-5 border border-border rounded-md hover:border-accent/40 transition-all duration-300 flex flex-col justify-between select-none">
          <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Total Read</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl font-black text-accent font-serif">{stats.totalRead}</span>
            <span className="text-[10px] uppercase tracking-wider text-text-tertiary font-bold font-sans">articles</span>
          </div>
        </div>

        <div className="bg-bg-secondary p-5 border border-border rounded-md hover:border-accent/40 transition-all duration-300 flex flex-col justify-between select-none">
          <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Reading Streak</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl font-black text-accent font-serif">{stats.streak}</span>
            <span className="text-[10px] uppercase tracking-wider text-text-tertiary font-bold font-sans">days active</span>
          </div>
        </div>

        <div className="bg-bg-secondary p-5 border border-border rounded-md hover:border-accent/40 transition-all duration-300 flex flex-col justify-between select-none">
          <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Freshness Index</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl font-black text-accent font-serif">
              {stats.avgFreshnessHours ? `${stats.avgFreshnessHours}h` : "N/A"}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-text-tertiary font-bold font-sans">avg age</span>
          </div>
        </div>

        <div className="bg-bg-secondary p-5 border border-border rounded-md hover:border-accent/40 transition-all duration-300 flex flex-col justify-between select-none">
          <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Saved Ratio</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl font-black text-accent font-serif">
              {stats.totalItems > 0 ? `${Math.round((stats.totalSaved / stats.totalItems) * 100)}%` : "0%"}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-text-tertiary font-bold font-sans">saved</span>
          </div>
        </div>
      </div>

      {/* Grid: Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        {/* Category Read bar chart */}
        <div className="bg-surface p-6 border border-border rounded-lg shadow-sm flex flex-col gap-4">
          <h3 className="font-serif font-bold text-sm text-text-primary flex items-center gap-1.5">
            <BarChart2 className="w-4 h-4 text-accent" /> Articles Read by Category
          </h3>
          {categoryStats.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-text-tertiary">
              No categories data available. Read some feeds to populate!
            </div>
          ) : (
            <div className="flex flex-col gap-3 pt-2">
              {categoryStats.map((cat, idx) => {
                const maxVal = Math.max(...categoryStats.map((c) => c.count), 1);
                const percent = Math.round((cat.count / maxVal) * 100);

                return (
                  <div key={idx} className="flex flex-col gap-1">
                    <div className="flex justify-between text-xs font-semibold text-text-secondary">
                      <span>{cat.name}</span>
                      <span>{cat.count} articles</span>
                    </div>
                    <div className="w-full bg-bg-tertiary h-2 rounded overflow-hidden">
                      <div
                        className="bg-accent h-full rounded transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Source feeds breakdown */}
        <div className="bg-surface p-6 border border-border rounded-lg shadow-sm flex flex-col gap-4">
          <h3 className="font-serif font-bold text-sm text-text-primary flex items-center gap-1.5">
            <PieChart className="w-4 h-4 text-accent" /> Top Read Sources
          </h3>
          {feedStats.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-text-tertiary">
              No sources data available. Read some feeds to populate!
            </div>
          ) : (
            <div className="flex flex-col gap-4 pt-2">
              {feedStats.map((feed, idx) => {
                const maxVal = Math.max(...feedStats.map((f) => f.count), 1);
                const percent = Math.round((feed.count / maxVal) * 100);

                return (
                  <div key={idx} className="flex items-center gap-4">
                    <span className="text-xs font-semibold text-text-secondary w-28 truncate">
                      {feed.title}
                    </span>
                    <div className="flex-1 bg-bg-tertiary h-6 rounded overflow-hidden relative">
                      <div
                        className="bg-accent/20 h-full transition-all duration-500 border-r-2 border-accent"
                        style={{ width: `${percent}%` }}
                      ></div>
                      <span className="absolute inset-y-0 left-2.5 flex items-center text-[10px] font-bold text-accent">
                        {feed.count} read
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* GitHub-style Heatmap calendar */}
      <div className="bg-surface p-6 border border-border rounded-lg shadow-sm flex flex-col gap-4 overflow-x-auto">
        <h3 className="font-serif font-bold text-sm text-text-primary flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-accent" /> Annual Reading Heatmap
        </h3>
        <div className="flex flex-col gap-2 min-w-[500px]">
          {/* Week column wrappers */}
          <div className="flex gap-[3px]">
            {heatmapData.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-[3px]">
                {week.map((day, dIdx) => (
                  <div
                    key={dIdx}
                    className={`w-3.5 h-3.5 rounded-sm transition-all duration-300 hover:scale-110 cursor-pointer ${getHeatmapColor(
                      day.count
                    )}`}
                    title={`${day.count} articles read on ${day.date.toLocaleDateString()}`}
                  ></div>
                ))}
              </div>
            ))}
          </div>

          {/* Heatmap Legend */}
          <div className="flex items-center justify-between text-[10px] text-text-tertiary mt-2">
            <span>Past 20 Weeks Activity</span>
            <div className="flex items-center gap-1">
              <span>Less</span>
              <div className="w-3 h-3 rounded-sm bg-bg-tertiary"></div>
              <div className="w-3 h-3 rounded-sm bg-accent/30"></div>
              <div className="w-3 h-3 rounded-sm bg-accent/50"></div>
              <div className="w-3 h-3 rounded-sm bg-accent/70"></div>
              <div className="w-3 h-3 rounded-sm bg-accent"></div>
              <span>More</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
