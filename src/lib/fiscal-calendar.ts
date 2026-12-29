import { quarterByIndex } from "./tax";
import { nextBusinessDay } from "./fiscal-deadline-day";
import type { ModeloId } from "./tax-quiz";
import type { Locale } from "./i18n";

export type CalendarModel = {
  id: ModeloId;
  period: string;
};

export type CalendarEntry = {
  date: string;
  originalDates: string[];
  start: string;
  models: CalendarModel[];
};

export function madridToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return get("year") + "-" + get("month") + "-" + get("day");
}

/** Próximos vencimientos (unos 12 meses), agrupados por fecha y en orden cronológico. */
export function upcomingFiscalCalendar(today: string, locale: Locale): CalendarEntry[] {
  const year = Number(today.slice(0, 4));
  const limit = (year + 1) + today.slice(4);
  const groups = new Map<string, CalendarEntry>();

  function add(start: string, original: string, id: ModeloId, period: string) {
    const date = nextBusinessDay(original);
    if (date < today || date > limit) return;
    let g = groups.get(date);
    if (!g) {
      g = { date, originalDates: [], start, models: [] };
      groups.set(date, g);
    }
    if (date !== original && !g.originalDates.includes(original)) g.originalDates.push(original);
    if (start < g.start) g.start = start;
    g.models.push({ id, period });
  }

  for (const y of [year - 1, year, year + 1]) {
    for (const q of [1, 2, 3, 4] as const) {
      const quarter = quarterByIndex(y, q, locale);
      for (const id of ["303", "130", "349"] as const) {
        add(quarter.windowStart, quarter.originalWindowEnd ?? quarter.windowEnd, id, quarter.label);
      }
      // Retenciones del 4T: del 1 al 20 de enero, antes que el 303 y el 130.
      const withholdingEnd = q === 4
        ? quarter.windowStart.slice(0, 8) + "20"
        : quarter.originalWindowEnd ?? quarter.windowEnd;
      for (const id of ["111", "115"] as const) add(quarter.windowStart, withholdingEnd, id, quarter.label);
    }
    const n = y + 1;
    const annual = (locale === "fr" ? "Année " : "Ejercicio ") + y;
    add(n + "-01-01", n + "-01-30", "390", annual);
    add(n + "-01-01", n + "-01-31", "180", annual);
    add(n + "-01-01", n + "-01-31", "190", annual);
    add(n + "-01-01", n + "-03-31", "721", annual);
    add(n + "-04-02", n + "-06-30", "100", annual);
  }

  const order: ModeloId[] = ["303", "130", "349", "111", "115", "390", "180", "190", "721", "100"];
  return [...groups.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((g) => ({ ...g, models: g.models.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) }));
}
