// Use the game's own synopsis for search previews on these landing pages.
type Feature = { en: string; pt: string; next: string };
export const features: Partial<Record<string, Feature>> = {
  'aeskiev/matinee': { en: 'Matinee – Guess the Movie Year in 20 Seconds', pt: 'Matinee – Adivinhe o ano de cada filme em 20 segundos', next: 'pocket-pilot' },
  'joefaron/play-fish-wrangler': { en: 'Fish Wrangler – Free Idle Fishing Game', pt: 'Fish Wrangler – Jogo de pesca casual online', next: 'cat-from-402' },
  'holotapcards/crown-daily': { en: 'Crown Daily – Five Daily Puzzles in English', pt: 'Crown Daily – Cinco desafios diários em inglês', next: 'tabword' },
  'muliache/pastel-drive': { en: 'Pastel Drive – Relaxing Endless Driving Game', pt: 'Pastel Drive – Dirija sem pressa por paisagens low poly', next: 'pocket-pilot' },
  'lucemia51/game-dna': { en: 'Game DNA – Playable Game Feel Demos for JavaScript', pt: 'Game DNA – Teste efeitos de jogos em JavaScript', next: 'grab-that-coin' },
  'bubble-boom': { en: 'Bubble Boom – Play Bubble Shooter Online', pt: 'Bubble Boom – Estoure bolhas coloridas online', next: '2048-daily' },
  'find-the-frog--hidden-objects': { en: 'Find the Frog – Hidden Object Game Online', pt: 'Find the Frog – Encontre os sapos escondidos', next: 'cat-from-402' },
  freedoom: { en: 'Freedoom Phase 1 – Play the Retro FPS Online', pt: 'Freedoom Phase 1 – Jogue o FPS retrô no navegador', next: 'tabwing' },
  'chess-online-playing': { en: 'Chess Online Playing – Play a Friend or the Computer', pt: 'Chess Online Playing – Xadrez contra amigos ou o PC', next: 'last-metro' },
  'age-of-tanks-warriors-td-war': { en: 'Age of Tanks Warriors – Tower Defense Online', pt: 'Age of Tanks Warriors – Defenda sua base online', next: 'last-metro' },
  'geometry-arrow-2': { en: 'Geometry Arrow 2 – Fly Through the Caves Online', pt: 'Geometry Arrow 2 – Desvie dos obstáculos nas cavernas', next: 'tabwing' },
  'moto-x3m': { en: 'Moto X3M – Play the Dirt Bike Racing Game Online', pt: 'Moto X3M – Corrida de moto com obstáculos online', next: 'grab-that-coin' },
};

// Keep existing search titles for these pages while offering a related original.
export const followUps: Partial<Record<string, string>> = {
  'your-obby-parkour': 'tabwing',
  'domino-online-multiplayer': '2048-daily',
  'wood-blocks-jam': '2048-daily',
  'tall-io': 'grab-that-coin',
  'galaxy-clicker': 'grab-that-coin',
  'idle-game-dev-simulator': 'grab-that-coin',
  worldguessr: 'pocket-pilot',
};
