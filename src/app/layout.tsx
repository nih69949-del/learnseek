import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import ThemeToggle from "@/components/ThemeToggle";
import VisitorCount from "@/components/VisitorCount";

// Runs before the page draws so dark mode never flashes white.
const THEME_SCRIPT = `try{var t=localStorage.getItem("learnseek:theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "LearnSeek: search YouTube, TikTok and more for study videos", template: "%s · LearnSeek" },
  applicationName: "LearnSeek",
  description:
    "Search YouTube, TikTok, Reddit, X and more at once for videos that explain exactly what you're learning. Filter by site, level, animation, and exam prep.",
  openGraph: {
    title: "LearnSeek",
    description: "One search for educational videos across YouTube, TikTok, Reddit, X and more.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1117" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <header className="topnav">
          <div className="topnav-left">
            <Link href="/" className="brand" aria-label="LearnSeek home">
              <Logo />
              <span>LearnSeek</span>
            </Link>
            <ThemeToggle />
          </div>
          <nav>
            {/* Checks in so "active now" stays accurate; the numbers show on the Saved page. */}
            <VisitorCount show={false} />
            <Link href="/foryou">For you</Link>
            <Link href="/how-to-use">How to use</Link>
            <Link href="/study">Study</Link>
            <Link href="/suggest">Suggest</Link>
            <Link href="/saved">Saved</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <span>© 2026 LearnSeek</span>
          <Link href="/suggest">Suggest a feature</Link>
          <Link href="/privacy">Privacy</Link>
        </footer>
      </body>
    </html>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="7" fill="none" stroke="#0969da" strokeWidth="2.4" />
      <path d="M9 7.8v5.4l4.4-2.7z" fill="#0969da" />
      <path d="m15.8 15.8 5 5" stroke="#0969da" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
