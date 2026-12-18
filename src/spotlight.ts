export const rotation = [
  'moto-x3m', 'age-of-tanks-warriors-td-war', 'cat-from-402', 'geometry-arrow-2', 'pairs',
  'chess-online-playing', 'pocket-pilot', 'golf-orbit', 'basket-random', 'grab-that-coin',
  'worldguessr', 'your-obby-parkour', 'last-metro', 'snow-rider-3d', 'tile-shift',
  'domino-online-multiplayer', 'tabwing', 'galaxy-clicker', 'wood-blocks-jam', 'tabword'
];
export function slot(date: Date) {
  const midnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (midnight - Date.UTC(2026, 11, 17)) / 86400000;
  return ((day % rotation.length) + rotation.length) % rotation.length;
}
