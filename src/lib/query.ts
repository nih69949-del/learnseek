export function normalizeQuery(q: string) {
  return q.replace(/\s+/g, " ").trim();
}

export function searchHref(q: string) {
  return `/search?q=${encodeURIComponent(normalizeQuery(q))}`;
}
