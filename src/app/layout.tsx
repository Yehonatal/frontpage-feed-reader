import type { Metadata } from "next";
import { Playfair_Display, Outfit } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { RegisterSW } from "@/components/RegisterSW";

const playfair = Playfair_Display({
    subsets: ["latin"],
    variable: "--font-serif",
    display: "swap",
    style: ["normal", "italic"],
});

const outfit = Outfit({
    subsets: ["latin"],
    variable: "--font-sans",
    display: "swap",
});

export const metadata: Metadata = {
    title: "Frontpage — Clean, Calm Feed Reader",
    description:
        "A clutter-free RSS, Atom, and newsletter feed reader designed for comfortable, distraction-free reading with AI capabilities.",
    manifest: "/manifest.json",
    appleWebApp: {
        capable: true,
        statusBarStyle: "default",
        title: "Frontpage",
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            className={`${outfit.variable} ${playfair.variable} h-full antialiased`}
            suppressHydrationWarning
        >
            <body
                className="min-h-full flex flex-col bg-bg-primary text-text-primary"
                suppressHydrationWarning
            >
                <AppProvider>
                    <RegisterSW />
                    {children}
                </AppProvider>
            </body>
        </html>
    );
}
