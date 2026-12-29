/** Domingo de Pascua (algoritmo gregoriano). */
function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Los plazos que terminan en sábado, domingo o festivo nacional pasan al siguiente día hábil. */
export function nextBusinessDay(date: string): string {
  const d = new Date(date + "T00:00:00Z");
  for (;;) {
    const year = d.getUTCFullYear();
    const goodFriday = easterSunday(year);
    goodFriday.setUTCDate(goodFriday.getUTCDate() - 2);
    const current = iso(d);
    const md = current.slice(5);
    const fixed = ["01-01", "01-06", "05-01", "08-15", "10-12", "11-01", "12-06", "12-08", "12-25"];
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6 && !fixed.includes(md) && current !== iso(goodFriday)) return current;
    d.setUTCDate(d.getUTCDate() + 1);
  }
}

