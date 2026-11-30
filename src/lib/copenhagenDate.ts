/** Datoer i export.json er væg-ur i Europe/Copenhagen, typisk uden zone. */

export function parseCopenhagen(date: string): number {
  const raw = String(date || '').trim().replace(' ', 'T');
  if (!raw) return NaN;
  if (/Z$|[+-]\d{2}:\d{2}$/.test(raw)) {
    return new Date(raw).getTime();
  }
  const wall = raw.length >= 19 ? raw.slice(0, 19) : raw;
  for (const off of ['+01:00', '+02:00']) {
    const ms = new Date(`${wall}${off}`).getTime();
    if (!Number.isFinite(ms)) continue;
    const fmt = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Europe/Copenhagen',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .format(ms)
      .replace(' ', 'T');
    if (fmt.startsWith(wall)) return ms;
  }
  return new Date(wall).getTime();
}
