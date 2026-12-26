import type { VideoResult } from "./types";

/** A video found by a source, before ranking adds relevance and labels. */
export type Candidate = Omit<VideoResult, "relevance" | "level" | "style" | "examFocused" | "why">;
