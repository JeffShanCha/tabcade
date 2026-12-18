// Only arcade launches on this device. Never store link keys, game states or query strings.
const key = 'tabcade.recent';
export function recentGames(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(list)) return list.filter(s => typeof s === 'string').slice(0,5);
  } catch {}
  return [];
}
export function remember(slug: string) {
  const next = [slug, ...recentGames().filter(s => s !== slug)].slice(0,5);
  try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
}
export function clearRecent() {
  try { localStorage.removeItem(key); } catch {}
}
