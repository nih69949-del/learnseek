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
  themeColor: "#fbf7ef",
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
          <span>LearnSeek finds videos on other sites. Creators own their videos.</span>
          <Link href="/privacy">Privacy</Link>
        </footer>
      </body>
    </html>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
      <circle cx="14" cy="14" r="10" fill="#1d2b53" />
      <path d="M11 9.5v9l7.5-4.5z" fill="#ffb627" />
      <path d="M21.5 21.5 28 28" stroke="#1d2b53" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
