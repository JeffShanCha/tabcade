// Tabcade addition (not part of the original 2048): ?daily turns on the daily board.
// Everyone gets the same tile sequence for the local calendar day, a separate save slot,
// and a Share button at the end. Loaded before the game scripts.
// Also Tabcade's: ?lang=pt swaps the page text to Portuguese (window.tabcadeT).
(function () {
  var pt = /[?&]lang=pt(&|$)/.test(location.search);
  window.tabcadeT = pt ? {
    win: 'Você venceu!', over: 'Fim de jogo!', daily: 'Diário', same: 'As mesmas peças pra todo mundo hoje, ',
    share: 'Compartilhar', copied: 'Copiado!', points: ' pontos · maior peça ', path: '/pt/play/2048-daily',
  } : {
    win: 'You win!', over: 'Game over!', daily: 'Daily', same: 'Same tiles for everyone today, ',
    share: 'Share', copied: 'Copied!', points: ' points · best tile ', path: '/play/2048-daily',
  };
  if (!pt) return;
  document.documentElement.lang = 'pt-BR';
  document.documentElement.classList.add('pt');
  document.addEventListener('DOMContentLoaded', function () {
    var set = function (sel, html) { var el = document.querySelector(sel); if (el) el.innerHTML = html; };
    set('.game-intro', 'Junte os números e chegue na <strong>peça 2048!</strong>');
    set('.restart-button', 'Novo jogo');
    set('.keep-playing-button', 'Continuar');
    set('.retry-button', 'Tentar de novo');
    set('.game-explanation', 'Use as setas ou deslize o dedo no tabuleiro pra mover as peças. Quando duas peças com o mesmo número se encostam, viram uma só.');
    set('.container > p:last-child', 'Criado por <a href="https://github.com/gabrielecirulli/2048" target="_blank" rel="noopener">Gabriele Cirulli</a> e hospedado pelo Tabcade sob a <a href="/licenses/2048.txt" target="_blank" rel="noopener">licença MIT</a>. Baseado no 1024, da Veewo Studio, e parecido em conceito com o Threes, de Asher Vollmer.');
  });
})();

(function () {
  if (!/[?&]daily\b/.test(location.search)) return;
  var T = window.tabcadeT;

  var edition = dailyEdition(T.path);
  var day = edition.day;
  window.tabcadeDaily = day;

  // mulberry32, seeded from the date string.
  var state;
  var reseed = function () {
    var h = 2166136261;
    for (var i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619);
    state = h >>> 0;
  };
  reseed();
  Math.random = function () {
    state = (state + 0x6D2B79F5) | 0;
    var t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.tabcadeDailyReseed = reseed;
  window.tabcadeDailyState = function () { return state; };
  window.tabcadeDailyRestore = function (saved) {
    // Older saves have a board but no generator state. Keep that board.
    if (Number.isInteger(saved)) state = saved | 0;
  };

  document.addEventListener('DOMContentLoaded', function () {
    document.title = 'Daily 2048 · ' + day;
    document.querySelector('.title').textContent = T.daily;
    document.querySelector('.game-intro').innerHTML = (edition.isToday() ? T.same : '') + '<strong>' + day + '</strong>.';

    var share = document.createElement('button');
    share.className = 'share-button';
    share.textContent = T.share;
    document.querySelector('.game-message .lower').appendChild(share);

    share.addEventListener('click', function () {
      var score = document.querySelector('.score-container').firstChild.textContent;
      var best = 0;
      document.querySelectorAll('.tile-inner').forEach(function (t) { best = Math.max(best, +t.textContent); });
      var text = 'Tabcade Daily 2048 · ' + day + '\n' + score + T.points + best;
      edition.share(text, this, T.copied);
    });
  });
})();
