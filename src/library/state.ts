export type Change = [id: string, saved: boolean];
export type Batch = { token: string; changes: Change[] };
export type Snapshot = { revision: number; ids: string[] };
export type Book = Snapshot & { queue: Batch[]; recovery?: string[] };
export type Shelf = { active: string | null; books: Record<string, Book> };

export const STORAGE = 'tabcade.library.v2';
export const validKey = (key: unknown): key is string =>
  typeof key === 'string' && /^[a-zA-Z0-9_-]{22,64}$/.test(key);
const validId = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-z0-9-]{1,60}\/[a-z0-9-]{1,80}$/.test(id);
const validIds = (ids: unknown): ids is string[] => Array.isArray(ids) && ids.every(validId);
export const validSnapshot = (s: Snapshot) =>
  Number.isSafeInteger(s?.revision) && s.revision >= 0 && validIds(s.ids);
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
  byte => byte.toString(16).padStart(2, '0')).join('');
export const blank = (): Shelf => ({ active: null, books: {} });
export const empty = (): Book => ({ ids: [], revision: 0, queue: [] });

function validBook(book: Book) {
  return validSnapshot(book) && (book.recovery === undefined || validIds(book.recovery))
    && Array.isArray(book.queue) && book.queue.every(batch => validKey(batch.token)
      && Array.isArray(batch.changes) && batch.changes.length > 0
      && batch.changes.every(([id, saved]) => validId(id) && typeof saved === 'boolean'));
}

// The old dirty bit cannot tell a deletion from an out-of-date snapshot.
// Keep it for review instead of sending it or inferring removals.
export function readShelf(storage: Storage): Shelf {
  const raw = storage.getItem(STORAGE);
  const state: Shelf = raw === null ? blank() : JSON.parse(raw);
  if (!state.books || typeof state.books !== 'object' || Array.isArray(state.books)
    || (state.active !== null && (!validKey(state.active) || !Object.hasOwn(state.books, state.active)))
    || !Object.entries(state.books).every(([key, book]) => validKey(key) && validBook(book))) {
    throw new Error('Invalid library storage');
  }
  const dirty = !!storage.getItem('libraryDirty');
  if (raw !== null && !dirty) return state;
  const ids = JSON.parse(storage.getItem('library') ?? '[]');
  const key = storage.getItem('libraryKey');
  if (!validIds(ids) || (key !== null && !validKey(key))) throw new Error('Invalid legacy library');
  if (key || ids.length) {
    const target = key || newKey();
    const book = state.books[target] ??= { ...empty(), ids };
    state.active ??= target;
    if (dirty || !key) book.recovery = [...new Set([...(book.recovery ?? []), ...ids])];
  }
  if (dirty || state.active) {
    storage.setItem(STORAGE, JSON.stringify(state));
    if (dirty) storage.removeItem('libraryDirty');
  }
  return state;
}

export function visible(book: Book) {
  const ids = new Set(book.ids);
  for (const batch of book.queue) {
    for (const [id, on] of batch.changes) {
      if (on) ids.add(id);
      else ids.delete(id);
    }
  }
  return [...ids];
}

export function enqueue(book: Book, changes: Change[]) {
  if (changes.length) book.queue.push({ token: newKey(), changes });
}

export function addMissing(book: Book, ids: string[]) {
  const existing = new Set(visible(book));
  const additions = [...new Set(ids)].filter(id => !existing.has(id));
  if (existing.size + additions.length > 500) return false;
  enqueue(book, additions.map(id => [id, true]));
  return true;
}

// A response can arrive after another tab has acknowledged this batch,
// or after new clicks. Never replace the queue with an earlier copy.
export function accept(book: Book, remote: Snapshot, acknowledged?: string) {
  if (remote.revision >= book.revision) {
    book.revision = remote.revision;
    book.ids = remote.ids;
  }
  if (acknowledged && book.queue[0]?.token === acknowledged) book.queue.shift();
}

export function activate(state: Shelf, key: string, snapshot: Snapshot, merge: boolean) {
  const target = state.books[key] ?? empty();
  accept(target, snapshot);
  if (merge && state.active && state.active !== key) {
    if (!addMissing(target, visible(state.books[state.active]))) return false;
  }
  state.books[key] = target;
  state.active = key;
  return true;
}
