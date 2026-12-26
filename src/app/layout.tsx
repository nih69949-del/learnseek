import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "LearnSeek: find the video that makes it click", template: "%s · LearnSeek" },
  description:
    "Search YouTube, TikTok, Reddit, X and more at once for videos that explain exactly what you're learning. Filter by length, level, animation, and exam prep.",
  openGraph: {
    title: "LearnSeek",
    description: "One search for educational videos across YouTube, TikTok, Reddit, X and more.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <header className="topnav">
          <Link href="/" className="brand" aria-label="LearnSeek home">
            <Logo />
            <span>LearnSeek</span>
          </Link>
          <nav>
            <Link href="/saved">Saved</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <span>© 2026 LearnSeek</span>
          <Link href="/privacy">Privacy</Link>
        </footer>
      </body>
    </html>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="7" fill="none" stroke="#0969da" strokeWidth="2.4" />
      <path d="M9 7.8v5.4l4.4-2.7z" fill="#0969da" />
      <path d="m15.8 15.8 5 5" stroke="#0969da" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
