import { parseCopenhagen } from '../src/lib/copenhagenDate.ts';

function isPublished(date: string, now: number): boolean {
  const t = parseCopenhagen(date);
  return Number.isFinite(t) && t <= now;
}

let failed = 0;
function check(name: string, cond: boolean, detail = '') {
  if (!cond) {
    failed += 1;
    console.error('FAIL', name, detail);
  } else console.log('ok', name);
}

const utc = new Date(parseCopenhagen('2026-11-30 19:12:06')).toISOString();
check('vintertid til UTC', utc === '2026-11-30T18:12:06.000Z', utc);

const summer = new Date(parseCopenhagen('2026-07-15 12:00:00')).toISOString();
check('sommertid til UTC', summer === '2026-07-15T10:00:00.000Z', summer);

const justAfter = Date.parse('2026-11-30T18:56:07Z');
check('udgivet i dansk tid før UTC-build', isPublished('2026-11-30 19:12:06', justAfter));
check('fremtidig dato er ikke ude', !isPublished('2026-11-30 21:00:00', justAfter));

if (failed) {
  console.error(failed, 'fejl');
  process.exit(1);
}
console.log('alle test ok');
