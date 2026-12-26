/* GET /api/coffeedb/similar?terms=strawberry,jasmine
   Live CoffeeDB lookup, run by Cloudflare Pages so the API key never reaches
   the browser. Needs the Pages secret COFFEEDB_KEY.
   CoffeeDB terms (2 Dec 2026): look up on demand, cache at most 24 h, never
   keep a copy of the catalogue. */
const API = 'https://www.coffeedb.pro/api/v1/coffee-lots';
const MAX_TERMS = 3;
const LOTS_PER_TERM = 15;
const CACHE_SECONDS = 86400;
// CoffeeDB can be slow: ask only for what toLot uses, and give it time. The page does not wait this long.
const WAIT_MS = 12000;
const FIELDS = 'id,name,countries,region,subregion,varieties_all,varieties,processing_methods,roast_level,tasting_notes,flavor_category,fermentation_details,farms,producers,roaster_name,coffeedb_url,image_url';

const list = value => (value ? [value] : []);
const names = (many, one) => (many?.length ? many.map(x => x.name) : list(one?.name));
const httpsUrl = value => (/^https:\/\//i.test(value || '') ? value : '');

export function parseTerms(raw) {
  const terms = String(raw || '').toLowerCase().split(',')
    .map(t => t.replace(/[^\p{L}\p{N} '-]/gu, ' ').replace(/\s+/g, ' ').trim())
    .filter(t => t.length > 2 && t.length <= 40);
  return [...new Set(terms)].slice(0, MAX_TERMS).sort();
}

export function toLot(x) {
  return {
    id: x.id, name: x.name || '', origin: x.countries?.name || '', region: x.region || '', subregion: x.subregion || '',
    variety: names(x.varieties_all, x.varieties), process: list(x.processing_methods?.name),
    roastLevel: x.roast_level || '', tastingNotes: x.tasting_notes || [], flavorCategory: x.flavor_category || '',
    fermentation: x.fermentation_details || '', farm: list(x.farms?.name), producer: list(x.producers?.name),
    roaster: x.roaster_name || '', sourceUrl: httpsUrl(x.coffeedb_url), imageUrl: httpsUrl(x.image_url),
  };
}

const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': status === 200 ? `public, max-age=${CACHE_SECONDS}` : 'no-store',
  },
});

export async function onRequestGet({ request, env, waitUntil }) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return reply({ error: 'same-origin only' }, 403);
  const terms = parseTerms(new URL(request.url).searchParams.get('terms'));
  if (!terms.length) return reply({ error: 'terms required' }, 400);
  if (!env.COFFEEDB_KEY) return reply({ error: 'CoffeeDB key not configured' }, 503);

  const cacheKey = new Request(`${new URL(request.url).origin}/api/coffeedb/similar?terms=${encodeURIComponent(terms.join(','))}`);
  const cached = await caches.default.match(cacheKey);
  if (cached) return cached;

  const results = await Promise.allSettled(terms.map(async term => {
    const query = new URLSearchParams({ search: term, enriched: 'true', archived: 'false', limit: String(LOTS_PER_TERM), fields: FIELDS });
    const res = await fetch(`${API}?${query}`, { headers: { 'X-API-Key': env.COFFEEDB_KEY }, signal: AbortSignal.timeout(WAIT_MS) });
    if (!res.ok) throw new Error(`CoffeeDB ${res.status}`);
    return (await res.json()).data || [];
  }));
  const answered = results.filter(r => r.status === 'fulfilled');
  if (!answered.length) {
    // Says why, so a slow answer, a refused key and a used-up quota can be told apart.
    const why = results[0].reason;
    return reply({ error: 'CoffeeDB unavailable', reason: why?.name === 'TimeoutError' ? 'timeout' : String(why?.message || '').match(/^CoffeeDB \d+$/)?.[0] || 'network' }, 502);
  }

  const lots = new Map(answered.flatMap(r => r.value).map(x => [x.id, toLot(x)]));
  const response = reply({ source: 'https://coffeedb.pro', retrievedAt: new Date().toISOString(), lots: [...lots.values()] });
  // A partial answer is still useful now, but must not be pinned for a day.
  if (answered.length < terms.length) response.headers.set('cache-control', 'no-store');
  else waitUntil(caches.default.put(cacheKey, response.clone()));
  return response;
}
