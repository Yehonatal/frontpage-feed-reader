# Frontpage

A privacy-first, distraction-free content aggregator that consolidates your RSS feeds, Atom feeds, and email newsletters into a beautifully typeset editorial dashboard.

![Frontpage Preview](./preview.png)

---

## Features

- **Ethiopic Editorial Minimalism**: A print-inspired design language utilizing warm alabaster themes, elegant serif/sans typography pairings, custom scrollbars, and double borders.
- **Tracker-Stripping Ingest**: Strips tracking pixels, iframe embeds, cookie nodes, inline stylesheet overrides, and tracking parameters from incoming newsletter/XML feeds.
- **Four Layout Modes**: Toggles between Standard list, Compact list, Card grid, and Split Pane viewports dynamically.
- **Local AI Engine (BYOK)**: Runs summaries, keyword tagging, and smart categorization directly from the client browser using your own OpenAI, Anthropic, or Gemini API keys.
- **Zero-barrier Guest Sandbox**: Explore a pre-seeded environment with 19 active RSS feeds across 5 technology categories using a local-first browser cache.
- **Offline Sync Queue**: Queues bookmarks and read/unread updates locally when offline and synchronizes them sequentially when reconnecting.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Database**: Neon Serverless PostgreSQL
- **ORM**: Drizzle ORM
- **Authentication**: Better Auth
- **Styling**: Tailwind CSS v4, CSS custom property themes (`tokens.css`)
- **Feed Parser**: RSS-Parser

---

## Getting Started

### Prerequisites

- Node.js (v18.x or later)
- A PostgreSQL database instance (e.g., Neon DB)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/frontpage-feed-reader.git
   cd frontpage-feed-reader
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

## Environment Variables

| Variable | Description |
|----------|------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Secret key used by Better Auth to encrypt user sessions |
| `BETTER_AUTH_URL` | Base canonical URL of the application |

---

## License

Built as a Frontend Mentor Product Challenge.
