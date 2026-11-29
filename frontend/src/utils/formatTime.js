export function formatTime(timestamp, now) {
  const s = Math.max(0, Math.floor(now / 1000 - timestamp));
  if (s < 5) return "Just now";
  if (s < 60) return `${s} seconds ago`;
  const m = Math.floor(s / 60);
  return m === 1 ? "1 minute ago" : `${m} minutes ago`;
}
export function articleUrl(event) {
  const lang = event.wiki?.match(/^(en|ar|de|fr|es|ja)wiki$/)?.[1];
  return lang
    ? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(event.title.replaceAll(" ", "_"))}`
    : null;
}
