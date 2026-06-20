import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { RegisterSW } from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: {
    default: 'አዋሽ · Awash',
    template: '%s · Awash',
  },
  description:
    'Every stream, one basin. Awash consolidates RSS feeds, Atom sources, and email newsletters into one private, tracker-free reading environment.',
  keywords: [
    'RSS reader', 'feed aggregator', 'Amharic', 'Ethiopic', 'fidel-tools', 'newsletter',
  ],
  authors: [{ name: 'Yehonatal' }],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Awash",
  },
  openGraph: {
    title: 'አዋሽ · Awash',
    description: 'Every stream, one basin.',
    siteName: 'Awash',
    locale: 'am_ET',
    alternateLocale: 'en_US',
    type: 'website',
  },
  icons: {
    icon: '/favicon.svg',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var prefs = localStorage.getItem('awash_guest_preferences') || localStorage.getItem('frontpage_guest_preferences');
                  var theme = 'system';
                  if (prefs) {
                    var parsed = JSON.parse(prefs);
                    if (parsed && parsed.theme) {
                      theme = parsed.theme;
                    }
                  }
                  var isDark = false;
                  if (theme === 'dark') {
                    isDark = true;
                  } else if (theme === 'system') {
                    isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  }
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..900&family=Inter:wght@400;500;600&family=Noto+Serif+Ethiopic:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-bg-primary text-text-primary" suppressHydrationWarning>
        <AppProvider>
          <RegisterSW />
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
