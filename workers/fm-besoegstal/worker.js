// fm-besoegstal: live besøgstal fra GoatCounter til Folkets Medie admin.
// GoatCounter-nøglen ligger som Worker-secret GOATCOUNTER_KEY (kun læse-ret).
// Kun GET. CORS kun for https://folketsmedie.pages.dev og https://mattomadsen.github.io. Svar caches 60 s.

const API = 'https://folketsmedie.goatcounter.com/api/v0';
const ALL_TIME_START = '2020-01-01T00:00:00Z';
const ALLOWED_ORIGINS = ['https://folketsmedie.pages.dev', 'https://mattomadsen.github.io'];
const TZ = 'Europe/Copenhagen';
const CACHE_SECONDS = 60;

const fmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function parts(d) {
  const o = {};
  for (const p of fmt.formatToParts(d)) if (p.type !== 'literal') o[p.type] = Number(p.value);
  return o;
}

// UTC-tidspunkt for kl. 00.00 i København på datoen y-m-d (klarer sommertid).
function localMidnightUtc(y, m, d) {
  const target = Date.UTC(y, m - 1, d, 0, 0, 0);
  let t = target;
  for (let i = 0; i < 3; i += 1) {
    const p = parts(new Date(t));
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    t -= asUtc - target;
  }
  return new Date(t);
}

function addDays(y, m, d, n) {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function weekdayMon0(y, m, d) {
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

function iso(d) {
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function ranges(now) {
  const p = parts(now);
  const today = { y: p.year, m: p.month, d: p.day };
  const tomorrowD = addDays(today.y, today.m, today.d, 1);
  const yesterdayD = addDays(today.y, today.m, today.d, -1);
  const mondayD = addDays(today.y, today.m, today.d, -weekdayMon0(today.y, today.m, today.d));
  const endNow = new Date(now.getTime() + 60 * 60 * 1000); // lidt frem, så alt til nu er med
  return {
    today: [localMidnightUtc(today.y, today.m, today.d), endNow],
    yesterday: [
      localMidnightUtc(yesterdayD.y, yesterdayD.m, yesterdayD.d),
      localMidnightUtc(today.y, today.m, today.d),
    ],
    week: [localMidnightUtc(mondayD.y, mondayD.m, mondayD.d), endNow],
    month: [localMidnightUtc(today.y, today.m, 1), endNow],
    all: [new Date(ALL_TIME_START), endNow],
    _tomorrow: localMidnightUtc(tomorrowD.y, tomorrowD.m, tomorrowD.d),
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gc(path, params, key) {
  const url = API + path + '?' + new URLSearchParams(params).toString();
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await fetch(url, {
      headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' },
    });
    if (res.status === 429) {
      const wait = Number(res.headers.get('Retry-After')) || 1;
      await sleep(Math.min(wait, 5) * 1000);
      continue;
    }
    if (!res.ok) throw new Error('GoatCounter ' + res.status + ' på ' + path);
    return res.json();
  }
  throw new Error('GoatCounter 429 på ' + path);
}

async function totalFor(range, key) {
  const j = await gc('/stats/total', { start: iso(range[0]), end: iso(range[1]) }, key);
  return Number(j.total || 0);
}

async function allHits(key) {
  const hits = [];
  const seen = new Set();
  for (let page = 0; page < 50; page += 1) {
    const params = { start: ALL_TIME_START, limit: '100' };
    if (seen.size) params.exclude_paths = [...seen].join(',');
    const j = await gc('/stats/hits', params, key);
    let fresh = 0;
    for (const h of j.hits || []) {
      if (h.path_id != null && seen.has(h.path_id)) continue;
      if (h.path_id != null) seen.add(h.path_id);
      fresh += 1;
      hits.push({ path: String(h.path || ''), count: Number(h.count || 0) });
    }
    if (!j.more || !fresh) break;
    await sleep(300);
  }
  hits.sort((a, b) => b.count - a.count || a.path.localeCompare(b.path));
  return hits;
}

async function buildStats(key) {
  const now = new Date();
  const r = ranges(now);
  // GoatCounter tillader 4 kald i sekundet: kør i to bidder.
  const [today, yesterday, week] = await Promise.all([
    totalFor(r.today, key),
    totalFor(r.yesterday, key),
    totalFor(r.week, key),
  ]);
  const [month, total, hits] = await Promise.all([
    totalFor(r.month, key),
    totalFor(r.all, key),
    allHits(key),
  ]);
  return {
    fetched: now.toISOString(),
    timezone: TZ,
    today,
    yesterday,
    week,
    month,
    total,
    hits,
  };
}

function corsHeaders(origin) {
  const h = { Vary: 'Origin' };
  if (ALLOWED_ORIGINS.includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'GET, OPTIONS';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}

function json(body, status, origin, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(origin),
      ...extra,
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== 'GET') {
      return json({ error: 'Kun GET' }, 405, origin, { Allow: 'GET, OPTIONS' });
    }
    if (!env.GOATCOUNTER_KEY) {
      return json({ error: 'Besøgstal ikke sat op' }, 503, origin);
    }

    const cache = caches.default;
    const cacheKey = new Request(new URL('/', request.url).toString() + 'fm-besoegstal-v1', { method: 'GET' });
    const cached = await cache.match(cacheKey);
    if (cached) {
      const body = await cached.text();
      return new Response(body, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'X-Cache': 'HIT',
          ...corsHeaders(origin),
        },
      });
    }

    try {
      const data = await buildStats(env.GOATCOUNTER_KEY);
      const body = JSON.stringify(data);
      ctx.waitUntil(
        cache.put(
          cacheKey,
          new Response(body, {
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=' + CACHE_SECONDS,
            },
          }),
        ),
      );
      return new Response(body, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'X-Cache': 'MISS',
          ...corsHeaders(origin),
        },
      });
    } catch (err) {
      return json({ error: 'Kunne ikke hente besøgstal' }, 502, origin);
    }
  },
};
