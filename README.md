# አዋሽ — Awash

> *Every stream, one basin.* / *ሁሉም ፍሰቶች፣ አንድ ተፋሰስ።*

![Awash Preview](./preview.png)

The Awash River is the only major river in Ethiopia that stays entirely within the country — it flows through the heart of the land and empties into a closed, self-contained basin. This app works the same way.

Awash consolidates your RSS feeds, Atom sources, and email newsletters into one private reading basin. No trackers. No noise. Your content, your basin.

---

## Features

- **Tracker-stripped Ingestion** — removes pixels, iframes, and tracking params at ingest
- **Four Layout Modes** — list, compact, card grid, split pane
- **Local AI Lens (BYOK)** — summaries, tags, and categorization run in your browser
- **Offline-first Sync Queue** — reads from your local basin when offline
- **Zero-barrier Sandbox** — 19 pre-seeded feeds, no account required
- **Ethiopic Editorial Design** — geology-inspired colors (basalt, teff, clay, silt, ochre) utilizing Bela Bereka and Loga Comic typefaces

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Database**: Neon Serverless PostgreSQL
- **ORM**: Drizzle ORM
- **Authentication**: Better Auth
- **Styling**: Tailwind CSS v4, custom geological property themes (`tokens.css`)

---

## Getting Started

### Prerequisites

- Node.js (v18.x or later)
- A PostgreSQL database instance (e.g., Neon DB)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Yehonatal/awash.git
   cd awash
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env` file in the root directory:
   ```env
   DATABASE_URL="postgresql://..."
   BETTER_AUTH_SECRET="your-crypto-secret-key"
   BETTER_AUTH_URL="http://localhost:3000"
   ```

4. **Sync Database Schema**
   ```bash
   npx drizzle-kit push
   ```

5. **Start the Development Server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## License

Built as a Frontend Mentor Product Challenge.
