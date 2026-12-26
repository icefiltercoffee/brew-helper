import { onRequestGet, parseTerms, toLot } from '../../brew-helper-site/functions/api/coffeedb/similar.js';

let pass = 0, total = 0;
function check(label, condition) { total++; if (condition) pass++; console.log(`${condition ? '✅' : '❌'} ${label}`); }

check('terms are cleaned, deduped and capped at three', parseTerms('Jasmine, jasmine,<b>,plum,peach,lime').join() === 'jasmine,peach,plum');
check('unsafe links are dropped', toLot({ id: '1', image_url: 'javascript:alert(1)' }).imageUrl === '');

const stored = [];
globalThis.caches = { default: { match: async () => undefined, put: async (k, v) => { stored.push(v); } } };
const call = (env, headers = { 'sec-fetch-site': 'same-origin' }, terms = 'plum,peach') =>
  onRequestGet({ request: new Request(`https://x.test/api/coffeedb/similar?terms=${terms}`, { headers }), env, waitUntil: () => {} });
const realFetch = globalThis.fetch;
const lots = Response.json.bind(Response, { data: [{ id: 'a', name: 'Lot A' }] });

check('other sites are refused', (await call({ COFFEEDB_KEY: 'k' }, {})).status === 403);
check('a missing key is reported, not faked', (await call({})).status === 503);
globalThis.fetch = async () => lots();
const ok = await call({ COFFEEDB_KEY: 'k' });
check('lots shared by several terms appear once', (await ok.json()).lots.length === 1 && stored.length === 1);
globalThis.fetch = async url => String(url).includes('plum') ? lots() : new Response('', { status: 429 });
const partial = await call({ COFFEEDB_KEY: 'k' });
check('a partial answer is served but not cached', partial.status === 200 && partial.headers.get('cache-control') === 'no-store' && stored.length === 1);
globalThis.fetch = async () => new Response('', { status: 500 });
check('an outage returns 502', (await call({ COFFEEDB_KEY: 'k' })).status === 502);
check('a refusal says why', (await (await call({ COFFEEDB_KEY: 'k' })).json()).reason === 'CoffeeDB 500');
globalThis.fetch = async () => { throw new DOMException('slow', 'TimeoutError'); };
check('a slow answer says so', (await (await call({ COFFEEDB_KEY: 'k' })).json()).reason === 'timeout');
globalThis.fetch = realFetch;

console.log(`\n${pass}/${total} CoffeeDB lookup checks passed.`);
if (pass !== total) process.exit(1);
