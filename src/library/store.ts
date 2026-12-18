import { blank, readShelf, STORAGE, type Shelf } from './state';

// Lock only the synchronous read/modify/write. A slow network must not block
// the next local click. Every tab re-reads the latest record inside the lock.
export async function exclusive<T>(name: string, run: () => T | Promise<T>): Promise<T> {
  if (navigator.locks) return await navigator.locks.request(name, run);
  return run();
}

export function createStore() {
  let shelf = blank();
  let temporary = false;

  function update(change?: (shelf: Shelf) => void) {
    const commit = () => {
      if (!temporary) {
        try { shelf = readShelf(localStorage); }
        catch { temporary = true; }
      }
      if (!change) return;
      change(shelf);
      if (!temporary) {
        try { localStorage.setItem(STORAGE, JSON.stringify(shelf)); }
        catch { temporary = true; }
      }
    };
    // Sandboxed pages can deny locks as well as storage.
    if (temporary) return Promise.resolve(commit());
    return exclusive('tabcade.library.state', commit).catch(error => {
      if (error.name !== 'SecurityError') throw error;
      temporary = true;
      commit();
    });
  }

  return {
    get shelf() { return shelf; },
    get temporary() { return temporary; },
    get current() { return shelf.active ? shelf.books[shelf.active] : undefined; },
    update
  };
}
export type Store = ReturnType<typeof createStore>;
