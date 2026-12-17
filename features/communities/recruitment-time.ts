// All recruitment windows use Kyiv civil time, independent of browser/server timezone.
export const RECRUITMENT_TIME_ZONE = 'Europe/Kyiv';
export const MAX_RECRUITMENT_MS = 4 * 60 * 60 * 1000;
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: RECRUITMENT_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
function parts(ms: number) {
  const p = Object.fromEntries(clock.formatToParts(ms).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}
export function recruitmentOpeningError(now = Date.now()): string | null {
  return parts(now).hour < 5 ? 'Створення одноразових груп доступне з 05:00 до 00:00 за київським часом.' : null;
}
export function recruitmentDeadlineError(deadline: string, now = Date.now()): string | null {
  const openingError = recruitmentOpeningError(now);
  if (openingError) return openingError;
  const end = Date.parse(deadline);
  if (!Number.isFinite(end) || end <= now) return 'Оберіть час завершення в майбутньому.';
  if (end - now > MAX_RECRUITMENT_MS) return 'Набір може тривати не більше 4 годин.';
  // The exact next midnight is allowed, but no instant after it is allowed.
  if (parts(end - 1).day !== parts(now).day) return 'Набір має завершитися не пізніше 00:00 за київським часом.';
  return null;
}
export function recruitmentDeadlineOptions(now: number): { value: string; label: string }[] {
  if (recruitmentOpeningError(now)) return [];
  const step = 5 * 60 * 1000;
  const result: { value: string; label: string }[] = [];
  for (let end = Math.floor(now / step) * step + step; end <= now + MAX_RECRUITMENT_MS; end += step) {
    const value = new Date(end).toISOString();
    if (recruitmentDeadlineError(value, now)) break;
    const { hour, minute } = parts(end);
    result.push({ value, label: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}${hour === 0 ? ' (опівночі)' : ''}` });
  }
  return result;
}
