import { validSnapshot, type Batch, type Snapshot } from './state';

export async function request(key: string, revision?: number, batch?: Batch) {
  const response = await fetch('/api/library', {
    method: batch ? 'PATCH' : 'GET',
    headers: { Authorization: 'Bearer ' + key, ...(batch && { 'Content-Type': 'application/json' }) },
    body: batch && JSON.stringify({ ...batch, revision }),
    credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok && !(batch && [409, 422].includes(response.status))) throw new Error('Sync failed');
  const snapshot: Snapshot = await response.json();
  if (!validSnapshot(snapshot)) throw new Error('Invalid library');
  return { snapshot, status: response.status };
}
