import { request } from './api';
import { activate, addMissing, empty, enqueue, newKey, STORAGE, validKey, visible, type Snapshot } from './state';
import { createStore } from './store';
import { synchronize } from './sync';

export function startLibrary() {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const pt = document.documentElement.lang === 'pt-BR';
  const t = (en: string, br: string) => pt ? br : en;
  const library = !!$('library-page');
  const catalog = new Set(document.querySelector('main')!.dataset.catalogIds!.split(' '));
  type Entry = [string, string, string, string, string, string?];
  const entries: Entry[] = library ? JSON.parse($('library-index').textContent!) : [];
  const titles = new Map(entries.map(([id, title]) => [id, title]));
  const title = (id: string) => titles.get(id) || id;
  let rendered = '';
  function renderFavorites(ids: string[]) {
    const selected = new Set(ids);
    const key = ids.join(' ');
    if (rendered === key) return;
    rendered = key;
    const list = $('list');
    const focus = list.contains(document.activeElement) ? Array.from(list.querySelectorAll('button')).indexOf(document.activeElement as HTMLButtonElement) : -1;
    const fragment = document.createDocumentFragment();
    for (const [id, name, path, genre, src, external] of entries) {
      if (!selected.has(id)) continue;
      const card = $<HTMLTemplateElement>('favorite').content.firstElementChild!.cloneNode(true) as HTMLElement;
      card.dataset.id = id;
      card.querySelector<HTMLAnchorElement>('.game-link')!.href = path;
      card.querySelector('.game-title')!.textContent = name;
      card.querySelector('.game-genre')!.textContent = genre;
      const art = card.querySelector('.art')!;
      const illustration = $<HTMLTemplateElement>('cover-' + id);
      if (src) {
        const img = new Image();
        img.alt = '';
        img.className = 'thumb';
        img.loading = 'lazy';
        img.src = src;
        art.append(img);
      } else if (illustration) art.append(illustration.content.cloneNode(true));
      else {
        art.setAttribute('aria-hidden', 'true');
        art.textContent = Array.from(name).slice(0, 2).join('').toUpperCase();
      }
      const play = card.querySelector<HTMLAnchorElement>('.actions a')!;
      if (external) {
        play.href = external;
        play.setAttribute('aria-label', play.textContent + ' · ' + name);
      } else play.remove();
      const button = card.querySelector('button')!;
      button.dataset.save = id;
      button.setAttribute('aria-label', t('Remove ', 'Remover ') + name);
      fragment.append(card);
    }
    list.replaceChildren(fragment);
    if (focus !== -1) {
      const remaining = list.querySelectorAll('button');
      (remaining[Math.min(focus, remaining.length - 1)] || $('empty').querySelector('a'))?.focus();
    }
  }
  const store = createStore();
  const localIds = () => store.current ? visible(store.current) : [];
  const listed = (ids: string[]) => ids.filter(id => catalog.has(id));
  function incoming() {
    if (!library) return null;
    const key = new URLSearchParams(location.hash.slice(1)).get('k');
    // A temporary preview needs its original URL to survive a reload.
    return store.temporary && key === store.shelf.active ? null : key;
  }
  let preview: { key: string; snapshot: Snapshot } | null = null;
  let running = false, again = false, failed = false, invalid = false, tooMany = false;
  let blocked: string | null = null;
  let feedback = false, dismissed = false;
  let timer: number;
  let generation = 0;

  function paintStatus() {
    const pending = !!store.current?.queue.length;
    const box = $('library-status');
    const full = blocked && blocked === store.current?.queue[0]?.token;
    const retry = failed && !store.temporary && !invalid;
    const warning = store.temporary || retry || invalid || full || tooMany;
    const message = invalid ? t('This library link is invalid.', 'Link de biblioteca inválido.')
      : store.temporary ? t('Changes only last on this page. Sync paused.', 'Alterações valem só nesta página. Sincronização pausada.')
      : full ? t('Library full. Cancel the pending addition to continue.', 'Biblioteca cheia. Cancele a inclusão pendente para continuar.')
      : tooMany ? t('Limit of 500 favorites. Remove a game before adding more.', 'Limite de 500 favoritos. Remova um jogo antes de adicionar outros.')
      : retry && incoming() ? t('Could not open the link.', 'Não foi possível abrir o link.')
      : retry && pending ? t('Saved here. Sync pending.', 'Salvo aqui. Sincronização pendente.')
      : retry ? t('Could not refresh favorites.', 'Não foi possível atualizar os favoritos.')
      : pending && !running ? t('Saved here. Sync pending.', 'Salvo aqui. Sincronização pendente.')
      : running || pending ? t('Syncing favorites…', 'Sincronizando favoritos…')
      : t('Favorites synced', 'Favoritos sincronizados');
    $('sync-message').textContent = message;
    $('sync-retry').hidden = !retry && !full && !(pending && !running && !store.temporary && !incoming());
    $('sync-dismiss').hidden = library || !warning;
    $('sync-refresh').hidden = !library || warning || running || pending || !store.current || incoming() !== null;
    $('sync-discard').hidden = !full;
    box.hidden = (!library && dismissed) || !(warning || feedback || pending || (library && !!store.current && !incoming()));
    box.toggleAttribute('data-compact', library && !warning);
    box.toggleAttribute('data-busy', running || pending);
    box.toggleAttribute('data-floating', !library);
  }

  function paintLibrary(ids: string[], count: number) {
    $('empty').hidden = count > 0 || incoming() !== null;
    $('list').hidden = count === 0;
    renderFavorites(ids);
    $('unlisted').hidden = count === ids.length;
    $('unlisted').textContent = t('Outside the current catalog', 'Fora do catálogo atual') + ' · ' + (ids.length - count);
    const { active, books } = store.shelf;
    const book = store.current;
    const link = $<HTMLDetailsElement>('link');
    link.hidden = !active || !book?.revision || !!book.queue.length || store.temporary || !!incoming();
    const url = $<HTMLInputElement>('url');
    const value = link.hidden ? '' : location.origin + location.pathname + '#k=' + active;
    if (url.value !== value) {
      link.open = false;
      $<HTMLDetailsElement>('disconnect-panel').open = false;
      url.value = value;
      $('copy').textContent = t('Copy link', 'Copiar link');
    }
    $<HTMLButtonElement>('disconnect').disabled = !!book?.recovery || running;
    const otherKeys = Object.keys(books).filter(key => key !== active);
    $('switcher').hidden = !otherKeys.length || !!incoming();
    $('others').replaceChildren(...otherKeys.map((key, i) => {
      const button = document.createElement('button');
      const games = listed(visible(books[key]));
      button.className = 'btn ghost';
      button.textContent = t('Library ', 'Biblioteca ') + (i + 1) + ' (' + games.length + ') · '
        + (games.slice(0, 3).map(title).join(', ') || t('Empty', 'Vazia'))
        + (books[key].queue.length || books[key].recovery ? t(' · Pending', ' · Pendente') : '');
      button.onclick = async () => {
        await store.update(s => { if (s.books[key]) s.active = key; });
        $<HTMLDetailsElement>('switcher').open = false;
        refresh();
      };
      return button;
    }));
    $('recovery').hidden = !book?.recovery || !!incoming() || store.temporary;
    if (book?.recovery) {
      $('recovery-games').textContent = book.recovery.map(title).join(', ') || t('Empty list', 'Lista vazia');
      for (const id of ['recover','keep']) $<HTMLButtonElement>(id).disabled = running || failed;
    }
    $('incoming').hidden = incoming() === null;
    const choice = !!preview && preview.key === incoming();
    $('comparison').textContent = choice
      ? t('On this device', 'Neste aparelho') + ' · ' + count + '  /  ' + t('In the link', 'No link') + ' · ' + listed(preview!.snapshot.ids).length
      : invalid || failed ? '' : t('Opening library…', 'Abrindo biblioteca…');
    for (const id of ['merge-note','open-only','merge']) $(id).hidden = !choice;
    if (choice) {
      const total = new Set([...ids, ...preview!.snapshot.ids]).size;
      $<HTMLButtonElement>('merge').disabled = !count || total > 500 || store.temporary;
      if (total > 500) $('comparison').textContent += t(' · Over 500 combined', ' · Mais de 500 ao juntar');
    }
  }

  function paint() {
    const ids = localIds();
    const count = listed(ids).length;
    if (library) paintLibrary(ids, count);
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-save]')) {
      const on = ids.includes(button.dataset.save!);
      button.disabled = incoming() !== null;
      if (library) { button.removeAttribute('aria-pressed'); continue; }
      button.setAttribute('aria-pressed', String(on));
      if (!button.hasAttribute('data-icon')) button.textContent = on ? t('Saved ✓', 'Salvo ✓') : t('Save', 'Salvar');
    }
    for (const badge of document.querySelectorAll<HTMLElement>('[data-lib-count]')) {
      badge.textContent = badge.hasAttribute('data-number') ? String(count) : count ? ' (' + count + ')' : '';
    }
    paintStatus();
  }

  function closeLink() {
    generation++;
    preview = null;
    invalid = failed = tooMany = false;
    history.replaceState(history.state, '', location.pathname + location.search);
  }

  async function choose(merge: boolean) {
    const target = preview;
    if (!target) return;
    const from = store.shelf.active;
    await store.update(s => {
      if (target.key !== incoming() || s.active !== from) return;
      tooMany = !activate(s, target.key, target.snapshot, merge);
    });
    if (store.shelf.active === target.key) {
      if (store.temporary) preview = null;
      else if (target.key === incoming()) closeLink();
    }
    paint();
    if (store.current?.queue.length && !tooMany && !incoming()) sync();
  }

  async function refresh() {
    const run = ++generation;
    invalid = failed = tooMany = false;
    preview = null;
    await store.update();
    if (run !== generation) return;
    const key = incoming();
    if (key === null) { sync(); return; }
    if (!validKey(key)) { invalid = true; paint(); return; }
    if (key === store.shelf.active) { closeLink(); sync(); return; }
    paint();
    try {
      const { snapshot } = await request(key);
      if (run !== generation || key !== incoming()) return;
      if (!snapshot.revision) invalid = true;
      else {
        preview = { key, snapshot };
        if (!store.shelf.active || store.temporary) await choose(false);
      }
    } catch { if (run === generation) failed = true; }
    paint();
  }

  async function sync() {
    if (running) { again = true; paint(); return; }
    const key = store.shelf.active;
    if (!key || store.temporary || incoming() !== null) { paint(); return; }
    running = true;
    failed = false;
    blocked = null;
    paint();
    try {
      const limit = await synchronize(store, key, paint);
      if (store.shelf.active === key) blocked = limit;
    } catch { if (store.shelf.active === key) failed = true; }
    running = false;
    if (again) {
      again = false;
      if (store.shelf.active !== key || (!blocked && store.current?.queue.length)) { sync(); return; }
    }
    paint();
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { feedback = false; paintStatus(); }, 2200);
  }

  document.addEventListener('click', async event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-save]');
    if (!button || incoming() !== null) return;
    event.preventDefault();
    const id = button.dataset.save!;
    const active = store.shelf.active;
    // Capture what was on screen. Two tabs pressing Save mean two adds,
    // even if one commits to local storage before the other gets its lock.
    const adding = !library && button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(adding));
    await store.update(s => {
      if (active && active !== s.active) return;
      s.active ??= newKey();
      const book = s.books[s.active] ??= empty();
      const ids = visible(book);
      if (ids.includes(id) === adding) return;
      tooMany = adding && ids.length >= 500;
      if (!tooMany) enqueue(book, [[id, adding]]);
    });
    dismissed = false;
    feedback = true;
    sync();
  });

  $('sync-dismiss').onclick = () => { dismissed = true; paintStatus(); };
  $('sync-retry').onclick = refresh;
  $('sync-refresh').onclick = refresh;
  $('sync-discard').onclick = async () => {
    await store.update(s => {
      const book = s.active && s.books[s.active];
      if (book && book.queue[0]?.token === blocked) book.queue.shift();
    });
    sync();
  };
  if (library) {
    $('open-only').onclick = () => choose(false);
    $('merge').onclick = () => choose(true);
    $('cancel').onclick = () => { closeLink(); sync(); };
    for (const action of ['recover','keep']) $(action).onclick = async () => {
      await store.update(s => {
        const book = s.active && s.books[s.active];
        if (!book || !book.recovery) return;
        tooMany = action === 'recover' && !addMissing(book, book.recovery);
        if (!tooMany) delete book.recovery;
      });
      sync();
    };
    $('disconnect').onclick = async () => {
      const key = store.shelf.active;
      if (!key || incoming() !== null || store.temporary || running) return;
      await store.update(s => {
        const book = s.books[key];
        if (s.active !== key || !book?.revision || book.queue.length || book.recovery) return;
        delete s.books[key];
        s.active = null;
      });
      if (!store.temporary && !store.shelf.books[key]) {
        try {
          if (localStorage.getItem('libraryKey') === key) {
            localStorage.removeItem('library');
            localStorage.removeItem('libraryKey');
          }
        } catch {}
      }
      refresh();
    };
    $('copy').onclick = async () => {
      const input = $<HTMLInputElement>('url');
      try {
        await navigator.clipboard.writeText(input.value);
        $('copy').textContent = $('copy').dataset.copied!;
      } catch { input.select(); }
    };
    window.addEventListener('hashchange', refresh);
  }
  window.addEventListener('storage', async e => {
    if (store.temporary || (e.key && e.key !== STORAGE && e.key !== 'libraryDirty')) return;
    await store.update();
    paint();
  });
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  window.addEventListener('online', refresh);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !incoming() && !store.temporary) refresh();
  });
  refresh();
}
