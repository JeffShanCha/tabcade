import { coinTables } from './coin-tables.js';
import { library } from './library.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Use the edge connection only for short-lived counters. No library keys or payloads.
    const peer = request.headers.get('CF-Connecting-IP');
    const submission = url.pathname === '/api/coin-tables' && request.method === 'POST';
    const limiter = submission ? env.TABLE_LIMIT : env.API_LIMIT;
    if (peer && limiter) {
      const bucket = submission ? 'submission' : url.pathname.startsWith('/api/library') ? 'library' : 'coin';
      const { success } = await limiter.limit({ key: bucket + ':' + peer });
      if (!success) return json({ error: 'too many requests' }, 429);
    }
    if (url.pathname === '/api/coin-tables') return coinTables(request, env.DB);
    const coinEvent = url.pathname.match(/^\/api\/coin-events\/(challenge|table|community)\/(open|shot|miss|retry|win|invite)$/);
    if (coinEvent) {
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      if (request.headers.get('origin') !== url.origin) return json({ error: 'bad origin' }, 403);
      const [, source, event] = coinEvent;
      if (event === 'open' && source !== 'challenge') return json({ error: 'bad event' }, 400);
      await env.DB.prepare(
        "INSERT INTO coin_events (day, source, event, total) VALUES (date('now'), ?1, ?2, 1) ON CONFLICT(day, source, event) DO UPDATE SET total = total + 1"
      ).bind(source, event).run();
      return new Response(null, { status: 204 });
    }
    const match = url.pathname.match(/^\/api\/library(?:\/([^/]+))?$/);
    return match ? library(request, env.DB, match[1]) : json({ error: 'not found' }, 404);
  },
};
