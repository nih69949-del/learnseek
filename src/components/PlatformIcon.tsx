import type { Platform } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { faviconFor } from "@/lib/favicon";

export default function PlatformBadge({ platform }: { platform: Platform }) {
  const icon = faviconFor(platform);
  return (
    <span className="platform-badge">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {icon && <img className="ls-favicon" src={icon} alt="" width={16} height={16} referrerPolicy="no-referrer" />}
      {PLATFORM_LABEL[platform]}
    </span>
  );
}
