import { request } from './api';
import { accept } from './state';
import { exclusive, type Store } from './store';

// Server receipts make a retry safe if a tab navigates away after the
// server commits, but before the local queue is updated.
export async function synchronize(store: Store, key: string, paint: () => void) {
  return exclusive('tabcade.library.network', async () => {
    await store.update();
    let conflicts = 0, pull = true;
    while (!store.temporary && store.shelf.active === key) {
      const book = store.shelf.books[key];
      const batch = book.queue[0];
      if (!batch && !pull) break;
      const { snapshot, status } = await request(key, book.revision, batch);
      if (snapshot.revision < book.revision) throw new Error('Older server revision');
      await store.update(state => {
        const current = state.books[key];
        if (current) accept(current, snapshot, status === 200 ? batch?.token : undefined);
      });
      paint();
      if (status === 422) return batch.token;
      // Bound contention without dropping the unacknowledged batch.
      if (status === 409) {
        if (++conflicts >= 5) throw new Error('Busy library');
      } else conflicts = 0;
      pull = false;
    }
    return null;
  });
}
