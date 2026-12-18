// English is the default at the root; Portuguese lives under /pt (Astro i18n, see astro.config.mjs).
// Components read the language from Astro.currentLocale ('en' or 'pt-BR').
import { GENRES } from './content.config';

export type Lang = 'en' | 'pt-BR';
export const LANGS: Lang[] = ['en', 'pt-BR'];
export const lang = (locale: string | undefined): Lang => (locale === 'pt-BR' ? 'pt-BR' : 'en');

// getStaticPaths for pages under src/pages/[...lang]: '' = English root, 'pt' = Portuguese.
// A function, not a shared array: Astro keeps a reference to what each getStaticPaths returns.
export const langParams = () => [{ params: { lang: undefined } }, { params: { lang: 'pt' } }];

// Same page in a language: '/play/x' <-> '/pt/play/x'. Takes an English (unprefixed) or prefixed path.
export const unprefix = (path: string) => path.replace(/^\/pt(?=\/|$|\?|#)/, '') || '/';
export const localize = (path: string, to: Lang) => {
  const base = unprefix(path);
  if (to === 'en') return base;
  return base === '/' ? '/pt' : base.startsWith('/?') || base.startsWith('/#') ? '/pt' + base.slice(1) : '/pt' + base;
};

export const GENRES_PT: Record<keyof typeof GENRES, string> = {
  action: 'Ação', adventure: 'Aventura', arcade: 'Arcade', board: 'Tabuleiro', card: 'Cartas', idle: 'Idle / incremental',
  platformer: 'Plataforma', puzzle: 'Quebra-cabeça', racing: 'Corrida', rpg: 'RPG', sandbox: 'Sandbox',
  shooter: 'Tiro', simulation: 'Simulação', sports: 'Esportes', strategy: 'Estratégia',
  survivors: 'Survivors-like', 'tower-defense': 'Tower defense', exploration: 'Exploração', other: 'Outros',
};

const en = {
  siteDescription: 'Play free browser games at Tabcade and discover indie games from small studios and solo developers.',
  navGames: 'Games', navLibrary: 'My library', navAbout: 'About',
  switchLabel: 'PT · Ver em português', switchShort: 'PT',
  footerAdd: 'Add or remove an indie game', footerPrivacy: 'Privacy',
  save: 'Save', saved: 'Saved ✓',
  saveAria: (t: string) => `Save ${t} to your library`,
  saveFeaturedAria: (t: string) => `Save featured ${t} to your library`,
  // Home
  homeH1: 'Free browser games', today: 'Today’s challenges', gameOfDay: 'Game of the day', play: (t: string) => `Play ${t}`,
  allGames: 'All games',
  shelfNote: 'Play arcade games here. Games marked <strong>Indie</strong> come from small studios and solo developers and open on their own sites.',
  // Cards
  daily: 'Daily', indie: 'Indie', by: (n: string) => `by ${n}`, playExternal: 'Dev site ↗',
  playExternalAria: (t: string) => `Dev site ↗ · Play ${t} (opens in a new tab)`,
  // Filters
  searchPlaceholder: 'Search title, author, tag…', searchAria: 'Search games', genre: 'Genre', allGenres: 'All genres',
  fMobile: 'Plays on mobile', fMultiplayer: 'Multiplayer', fAi: 'Made with AI', fNoNeeds: 'Nothing to bring', fNoAds: 'No in-game ads',
  gamesCount: (n: number) => `${n} games`, noMatch: 'No game matches these filters.',
  // Play page
  backArcade: '← Back to the arcade', startGame: 'Start game', openPlayer: 'Open in new tab ↗', openPlaygama: 'Open on Playgama ↗',
  playgamaPrivacy: 'Playgama privacy ↗', sourceCode: 'Source code ↗', howToPlay: 'How to play', moreGames: 'More games',
  enableJs: 'Enable JavaScript to play Grab That Coin.', playTitle: (t: string) => `Play ${t}`,
  seoPlay: (t: string) => `${t}: Play Free Online, No Download`,
  seoPlayDesc: (t: string, d: string, mobile: boolean) => `Play ${t} free in your browser${mobile ? ', on desktop or phone' : ''}. ${d}`,
  seoIndie: (t: string, dev?: string) => `${t}: Indie Browser Game${dev ? ` by ${dev}` : ''}`,
  seoIndieDesc: (t: string, d: string) => `${t} is an indie game you play in the browser. ${d}`,
  notePlaygama: 'Hosted by Playgama, which may show ads and use cookies.',
  noteDoom: 'Hosted on GitHub Pages. The first load transfers about 35 MB.',
  noteDaily: 'Made for Tabcade. A new puzzle every day; your progress is saved in this browser.',
  noteTabcade: 'Hosted by Tabcade. Your progress is saved in this browser.',
  // Indie pages
  allIndies: '← All indie games', catalog: '← Catalog', screenshotOf: (t: string) => `Screenshot of ${t}`,
  playDevSite: "Play on the developer's site ↗", gamePage: 'Game page', originalPost: (s: string) => `Original post (${s})`,
  sourceCodeLink: 'Source code', devSite: (n: string) => `${n}'s site`,
  fGenre: 'Genre', fStage: 'Stage', fTouch: 'Mobile / touch', fMulti: 'Multiplayer', fMadeAi: 'Made with AI', fAds: 'Ads in the game',
  fPurchases: 'Purchases', fNeeds: 'You need', fAdded: 'Added', yes: 'Yes', no: 'No', notChecked: 'Not checked yet', notStated: 'Not stated',
  local: 'Local', online: 'Online', nothingNeeded: 'Nothing, runs in the browser',
  somethingWrong: 'Something wrong?', editManifest: "Edit this game's manifest",
  devDescription: (n: string) => `Browser games by ${n}.`, gameCount: (n: number) => `${n} ${n === 1 ? 'game' : 'games'}`,
  // Library
  libTitle: 'My library', libDescription: 'Games you saved to play later, on any device with your library link.',
  libLink: 'Your library link',
  libLinkNote: 'Open this private link on your other devices to sync favorites. Anyone with the link can see and edit them. Scores and game progress stay on each device.',
  copyLink: 'Copy link', copied: 'Copied ✓',
  libEmpty: 'Nothing saved yet. Find a game in the <a href="/">catalog</a> and press Save.',
  // 404
  notFound: 'Not found', notFoundH1: 'Page not found', notFoundText: 'That game or page isn\'t here. <a href="/">Back to the arcade</a>.',
  // About
  aboutTitle: 'About', aboutDescription: (s: string) => `What ${s} is, how games are picked, and how to add or remove one.`,
};

type Strings = typeof en;

const pt: Strings = {
  siteDescription: 'Jogue de graça no navegador no Tabcade e conheça jogos indie de estúdios pequenos e devs solo.',
  navGames: 'Jogos', navLibrary: 'Minha biblioteca', navAbout: 'Sobre',
  switchLabel: 'EN · View in English', switchShort: 'EN',
  footerAdd: 'Adicionar ou remover um jogo indie', footerPrivacy: 'Privacidade',
  save: 'Salvar', saved: 'Salvo ✓',
  saveAria: (t) => `Salvar ${t} na sua biblioteca`,
  saveFeaturedAria: (t) => `Salvar o destaque ${t} na sua biblioteca`,
  homeH1: 'Jogos grátis no navegador', today: 'Desafios de hoje', gameOfDay: 'Jogo do dia', play: (t) => `Jogar ${t}`,
  allGames: 'Todos os jogos',
  shelfNote: 'Jogue os games de fliperama aqui mesmo. Os marcados como <strong>Indie</strong> são de estúdios pequenos e devs solo e abrem no site deles.',
  daily: 'Diário', indie: 'Indie', by: (n) => `de ${n}`, playExternal: 'Site do dev ↗',
  playExternalAria: (t) => `Site do dev ↗ · Jogar ${t} (abre em outra aba)`,
  searchPlaceholder: 'Busque por título, autor, tag…', searchAria: 'Buscar jogos', genre: 'Gênero', allGenres: 'Todos os gêneros',
  fMobile: 'Roda no celular', fMultiplayer: 'Multiplayer', fAi: 'Feito com IA', fNoNeeds: 'Não precisa de nada', fNoAds: 'Sem anúncios no jogo',
  gamesCount: (n) => `${n} jogos`, noMatch: 'Nenhum jogo bate com esses filtros.',
  backArcade: '← Voltar pro fliperama', startGame: 'Começar', openPlayer: 'Abrir em nova aba ↗', openPlaygama: 'Abrir na Playgama ↗',
  playgamaPrivacy: 'Privacidade da Playgama ↗', sourceCode: 'Código-fonte ↗', howToPlay: 'Como jogar', moreGames: 'Mais jogos',
  enableJs: 'Ative o JavaScript pra jogar Grab That Coin.', playTitle: (t) => `Jogar ${t}`,
  seoPlay: (t) => `${t}: Jogue Grátis Online, Sem Baixar`,
  seoPlayDesc: (t, d, mobile) => `Jogue ${t} grátis no navegador${mobile ? ', no PC ou no celular' : ''}. ${d}`,
  seoIndie: (t, dev) => `${t}: Jogo Indie de Navegador${dev ? ` de ${dev}` : ''}`,
  seoIndieDesc: (t, d) => `${t} é um jogo indie que roda no navegador. ${d}`,
  notePlaygama: 'Hospedado pela Playgama, que pode mostrar anúncios e usar cookies.',
  noteDoom: 'Hospedado no GitHub Pages. O primeiro carregamento baixa uns 35 MB.',
  noteDaily: 'Feito pro Tabcade. Desafio novo todo dia; seu progresso fica salvo neste navegador.',
  noteTabcade: 'Hospedado pelo Tabcade. Seu progresso fica salvo neste navegador.',
  allIndies: '← Todos os jogos indie', catalog: '← Catálogo', screenshotOf: (t) => `Imagem de ${t}`,
  playDevSite: 'Jogar no site do dev ↗', gamePage: 'Página do jogo', originalPost: (s) => `Post original (${s})`,
  sourceCodeLink: 'Código-fonte', devSite: (n) => `Site de ${n}`,
  fGenre: 'Gênero', fStage: 'Fase', fTouch: 'Celular / toque', fMulti: 'Multiplayer', fMadeAi: 'Feito com IA', fAds: 'Anúncios no jogo',
  fPurchases: 'Compras', fNeeds: 'Você precisa de', fAdded: 'Adicionado em', yes: 'Sim', no: 'Não', notChecked: 'Ainda não conferido', notStated: 'Não informado',
  local: 'Local', online: 'Online', nothingNeeded: 'Nada, roda no navegador',
  somethingWrong: 'Algo errado?', editManifest: 'Edite o manifesto deste jogo',
  devDescription: (n) => `Jogos de navegador de ${n}.`, gameCount: (n) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`,
  libTitle: 'Minha biblioteca', libDescription: 'Jogos que você salvou pra jogar depois, em qualquer aparelho com o link da sua biblioteca.',
  libLink: 'Link da sua biblioteca',
  libLinkNote: 'Abra este link privado em outro aparelho para sincronizar os favoritos. Quem tiver o link pode ver e editar a lista. Placares e partidas ficam em cada aparelho.',
  copyLink: 'Copiar link', copied: 'Copiado ✓',
  libEmpty: 'Nada salvo ainda. Ache um jogo no <a href="/pt">catálogo</a> e toque em Salvar.',
  notFound: 'Não encontrado', notFoundH1: 'Página não encontrada', notFoundText: 'Esse jogo ou página não está aqui. <a href="/pt">Voltar pro fliperama</a>.',
  aboutTitle: 'Sobre', aboutDescription: (s) => `O que é o ${s}, como os jogos são escolhidos e como adicionar ou remover um.`,
};

export const strings = (locale: string | undefined) => (lang(locale) === 'pt-BR' ? pt : en);
export const genreLabel = (genre: keyof typeof GENRES, locale: string | undefined) =>
  (lang(locale) === 'pt-BR' ? GENRES_PT : GENRES)[genre];
