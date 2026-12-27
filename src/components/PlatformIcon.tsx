import type { Platform } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { faviconFor } from "@/lib/favicon";

// Simple neutral marks (not the companies' logos): a colored dot and the name.
export const PLATFORM_COLOR: Record<Platform, string> = {
  youtube: "#e5484d",
  tiktok: "#1f1f2e",
  reddit: "#f76b15",
  x: "#3a3a3a",
  instagram: "#d6409f",
  vimeo: "#0090ff",
  khan: "#12a594",
  web: "#6e56cf",
};

export default function PlatformBadge({ platform }: { platform: Platform }) {
  return (
    <span className="platform-badge">
      {faviconFor(platform) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ls-favicon" src={faviconFor(platform)!} alt="" width={16} height={16} referrerPolicy="no-referrer" />
      )}
      {PLATFORM_LABEL[platform]}
    </span>
  );
}
