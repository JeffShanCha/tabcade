import { APARTMENTS, ROUNDS, buildNight, isMessy, validAnswers } from './puzzle.js';
import { H, W, WH, WW, drawBuilding, windowBox } from './art.js';
import { strings } from './strings.js';

const params = new URL(location.href).searchParams;
const pt = params.get('lang') === 'pt';
const t = pt ? strings.pt : strings.en;
const lang = pt ? 'pt-BR' : 'en';
document.documentElement.lang = lang;
document.title = t.title + ' · Tabcade';
const { day } = window.dailyEdition(pt ? '/pt/play/cat-from-402' : '/play/cat-from-402');
const dailyNight = buildNight(day);
let night = dailyNight;
let practice = false;
const demo = buildNight('2000-04-02')[2];
const storageKey = 'tabcade.cat402.v2.' + day;
let answers = [];
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (validAnswers(saved, night)) answers = saved;
} catch {
  /* Browser storage is optional. */
}
const dailyAnswers = answers;
let index = Math.min(answers.length, ROUNDS - 1);
let phase = answers.length === ROUNDS ? 'done' : 'intro';
let timeLeft = 0,
  previous = 0,
  timer, blink;
const $ = selector => document.querySelector(selector);
const action = $('#action'),
  message = $('#message'),
  detail = $('#detail'),
  clock = $('#clock');
const buttons = APARTMENTS.map((n, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'window';
  const { x, y } = windowBox(i);
  Object.assign(button.style, {
    left: (x / W) * 100 + '%',
    top: (y / H) * 100 + '%',
    width: (WW / W) * 100 + '%',
    height: (WH / H) * 100 + '%'
  });
  button.addEventListener('click', () => choose(n));
  $('#windows').append(button);
  return button;
});
const score = () => answers.filter((n, i) => n === night[i].target).length;
const dateLabel = new Intl.DateTimeFormat(lang, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
}).format(new Date(day + 'T12:00:00Z'));
$('h1').textContent = t.title;
$('h1').hidden = window !== parent;
$('time').dateTime = day;
$('time').textContent = dateLabel;
$('#facade').setAttribute('aria-label', t.stage);
$('#manual textarea').setAttribute('aria-label', t.copy);
$('#dismiss').textContent = t.close;
$('#dismiss').onclick = () => {
  $('#manual').hidden = true;
  action.focus();
};

function render() {
  const round = phase === 'intro' ? demo : night[index];
  const chosen = answers[index];
  $('#facade').dataset.phase = phase;
  drawBuilding($('canvas'), round, phase, chosen);
  buttons.forEach((button, i) => {
    const room = round.rooms[i],
      open = room.lit && phase !== 'blink';
    const state = Number(isMessy(room, round.target, phase));
    button.setAttribute(
      'aria-label',
      t.apt + ' ' + room.number + ' · ' + (open ? t.items[room.object][state] : t.shut)
    );
    button.setAttribute('aria-disabled', String(!(phase === 'pick' && open)));
    button.tabIndex = open && ['study', 'pick'].includes(phase) ? 0 : -1;
  });
  $('#round').textContent =
    phase === 'done' ? t.score + ' ' + score() + '/' + ROUNDS : t.round + ' ' + (index + 1) + '/' + ROUNDS;
  clock.hidden = practice || phase !== 'study';
  $('#mode').hidden = !practice && !['intro','done'].includes(phase);
  $('#mode').textContent = practice ? t.daily : t.practice;
  $('time').textContent = practice ? t.training : dateLabel;
  action.hidden = ['blink', 'pick'].includes(phase);
  detail.hidden = true;
  if (phase === 'done') {
    message.textContent = t.end(score());
    detail.textContent =
      answers.map((n, i) => (n === night[i].target ? '🐾' : '·')).join('  ') + '   ' + (practice ? t.training : t.tomorrow);
    detail.hidden = false;
    action.textContent = practice ? t.again : t.share;
  } else if (phase === 'reveal') {
    message.textContent = chosen === round.target ? t.win(round.target) : t.lose(round.target);
    const room = round.rooms.find(r => r.number === round.target);
    const labels = t.items[room.object];
    detail.textContent = labels[Number(room.startsMessy)] + ' → ' + labels[Number(!room.startsMessy)];
    detail.hidden = false;
    action.textContent = index === ROUNDS - 1 ? t.result : t.next;
  } else {
    message.textContent = { intro: t.intro, study: t.study, blink: t.blink, pick: t.choose }[phase];
    action.textContent = phase === 'intro' ? t.start : t.ready;
  }
}

function study() {
  phase = 'study';
  timeLeft = 8;
  previous = performance.now();
  clock.textContent = '8 s';
  render();
  if (practice) return;
  timer = setInterval(() => {
    const now = performance.now();
    if (!document.hidden) timeLeft -= (now - previous) / 1000;
    previous = now;
    clock.textContent = Math.max(0, Math.ceil(timeLeft)) + ' s';
    if (timeLeft <= 0) closeBlinds();
  }, 100);
}
document.addEventListener('visibilitychange', () => {
  previous = performance.now();
});

function closeBlinds() {
  if (phase !== 'study') return;
  clearInterval(timer);
  phase = 'blink';
  render();
  blink = setTimeout(() => {
    phase = 'pick';
    render();
    if (document.activeElement === document.body || buttons.includes(document.activeElement)) {
      buttons.find((_, i) => night[index].rooms[i].lit)?.focus({ preventScroll: true });
    }
  }, 650);
}

function choose(number) {
  if (phase !== 'pick' || !night[index].rooms.some(r => r.lit && r.number === number)) return;
  answers.push(number);
  try {
    if (!practice) localStorage.setItem(storageKey, JSON.stringify(answers));
  } catch {
    /* Private mode. */
  }
  phase = 'reveal';
  render();
  action.focus({ preventScroll: true });
}

async function share() {
  const url = new URL(pt ? '/pt/play/cat-from-402' : '/play/cat-from-402', location.origin);
  url.searchParams.set('day', day);
  const marks = answers.map((n, i) => (n === night[i].target ? '🐾' : '⬛')).join('');
  const text = t.title + ' · ' + dateLabel + '\n' + marks + ' ' + score() + '/' + ROUNDS;
  if (navigator.share) {
    try {
      await navigator.share({ title: t.title, text, url: url.href });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const full = text + '\n' + url.href;
  try {
    await navigator.clipboard.writeText(full);
    message.textContent = t.copied;
  } catch {
    $('#manual').hidden = false;
    const field = $('#manual textarea');
    field.value = full;
    field.select();
  }
}
function changeMode(train) {
  clearInterval(timer);
  clearTimeout(blink);
  $('#manual').hidden = true;
  practice = train;
  if (train) {
    // Numeric seeds outside the range of date keys.
    night = buildNight(String(100000000 + Math.floor(Math.random() * 1000000000)));
    answers = [];
    index = 0;
    study();
  } else {
    night = dailyNight;
    answers = dailyAnswers;
    index = Math.min(answers.length, ROUNDS - 1);
    phase = answers.length === ROUNDS ? 'done' : 'intro';
    render();
  }
  action.focus({preventScroll: true});
}
$('#mode').onclick = () => changeMode(!practice);
action.onclick = () => {
  if (phase === 'intro') study();
  else if (phase === 'study') closeBlinds();
  else if (phase === 'reveal') {
    if (index === ROUNDS - 1) {
      phase = 'done';
      render();
    } else {
      index++;
      study();
    }
  } else if (phase === 'done') {
    if (practice) changeMode(true);
    else share();
  }
};
render();
