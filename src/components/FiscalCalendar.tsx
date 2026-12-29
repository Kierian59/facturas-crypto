"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { asistenteCopy } from "@/lib/asistente-i18n";
import { formatDate } from "@/lib/format";
import { madridToday, upcomingFiscalCalendar } from "@/lib/fiscal-calendar";
import {
  computePlan, isQuizComplete, MODELO_LINKS, normalizeAnswers,
  type ModeloId, type ModeloStatus, type QuizAnswers,
} from "@/lib/tax-quiz";

const QUIZ_KEY = "facturas-crypto-asistente-quiz-v1";

const COPY = {
  es: {
    kicker: "Hacienda",
    title: "Calendario fiscal",
    sub: "Próximos plazos para autónomos en España durante los próximos 12 meses.",
    next: "Próximo plazo",
    nextMine: "Tu próximo plazo",
    mine: "Según tu quiz",
    review: "Revisar",
    legend: "Los modelos resaltados son los que resultan de tu quiz fiscal.",
    noQuiz: "Haz el quiz fiscal para resaltar los modelos que te corresponden.",
    quiz: "Hacer el quiz →",
    reviewQuiz: "Ver mi asistente fiscal →",
    today: "Hoy",
    tomorrow: "Mañana",
    inDays: "En",
    days: "días",
    open: "Plazo abierto",
    from: "Desde el",
    until: "Hasta el",
    moved: "Trasladado desde el",
    movedEnd: "porque ese día no es hábil.",
    original: "Plazo inicial trasladado al siguiente día hábil:",
    yearAll: "Todos los modelos",
    onlyMine: "Solo mis modelos",
    empty: "No hay próximos plazos para mostrar.",
    note: "Las fechas son orientativas. Si el último día cae en fin de semana o festivo, el plazo pasa al siguiente día hábil; también puede haber festivos autonómicos o locales. Si domicilias el pago, el plazo termina antes. La AEAT publica cada año las fechas exactas de la Renta.",
    official: "Calendario oficial de la AEAT ↗",
  },
  fr: {
    kicker: "Hacienda",
    title: "Calendrier fiscal",
    sub: "Prochaines échéances des autónomos en Espagne pour les 12 prochains mois.",
    next: "Prochaine échéance",
    nextMine: "Ta prochaine échéance",
    mine: "Selon ton quiz",
    review: "À vérifier",
    legend: "Les modèles mis en évidence sont ceux qui résultent de ton quiz fiscal.",
    noQuiz: "Fais le quiz fiscal pour mettre en évidence les modèles qui te concernent.",
    quiz: "Faire le quiz →",
    reviewQuiz: "Voir mon assistant fiscal →",
    today: "Aujourd'hui",
    tomorrow: "Demain",
    inDays: "Dans",
    days: "jours",
    open: "Délai ouvert",
    from: "À partir du",
    until: "Jusqu'au",
    moved: "Reporté depuis le",
    movedEnd: "car ce jour n'est pas ouvré.",
    original: "Échéances initiales reportées au jour ouvré suivant :",
    yearAll: "Tous les modèles",
    onlyMine: "Mes modèles uniquement",
    empty: "Aucune échéance à venir à afficher.",
    note: "Dates indicatives. Si le dernier jour tombe un week-end ou un jour férié, l'échéance est reportée au jour ouvré suivant ; il peut aussi y avoir des jours fériés régionaux ou locaux. En cas de prélèvement, le délai se termine plus tôt. L'AEAT publie chaque année les dates exactes de la déclaration de revenus.",
    official: "Calendrier officiel de l'AEAT ↗",
  },
};

function longDate(date: string, locale: "es" | "fr"): string {
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "es-ES", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(date + "T12:00:00Z"));
}

export function FiscalCalendar() {
  const { settings } = useStore();
  const locale = settings.locale === "fr" ? "fr" : "es";
  const c = COPY[locale];
  const names = asistenteCopy(locale).names;
  const [today, setToday] = useState<string | null>(null);
  const [userModels, setUserModels] = useState<Partial<Record<ModeloId, ModeloStatus>> | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);

  useEffect(() => {
    const update = () => setToday(madridToday());
    update();
    try {
      const raw = localStorage.getItem(QUIZ_KEY);
      if (raw) {
        const p = JSON.parse(raw) as { answers?: Partial<QuizAnswers>; done?: boolean };
        const answers = normalizeAnswers(p.answers);
        if (p.done && isQuizComplete(answers)) {
          const plan = computePlan(answers);
          const map: Partial<Record<ModeloId, ModeloStatus>> = {};
          for (const m of [...plan.trimestrales, ...plan.anuales]) map[m.id] = m.status;
          setUserModels(map);
        }
      }
    } catch {
      /* Sin quiz guardado: calendario general. */
    }
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, []);

  const entries = useMemo(() => today ? upcomingFiscalCalendar(today, locale) : [], [today, locale]);
  const relevant = (id: ModeloId) => !userModels || !!userModels[id];
  const next = entries.find((e) => e.models.some((m) => relevant(m.id)));
  const visible = entries
    .map((e) => ({ ...e, models: onlyMine && userModels ? e.models.filter((m) => userModels[m.id]) : e.models }))
    .filter((e) => e.models.length > 0);

  return (
    <div className="min-w-0 text-forest">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{c.kicker}</p>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-forest sm:text-[28px]">{c.title}</h1>
          <p className="mt-2 text-sm font-medium text-ink-soft">{c.sub}</p>
        </div>
        <Link href="/asistente" className="text-[13px] font-bold text-forest underline-offset-2 hover:underline">
          {userModels ? c.reviewQuiz : c.quiz}
        </Link>
      </div>

      {today ? (
        <>
          {userModels ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-medium text-ink-soft">
                <span className="h-3 w-3 shrink-0 rounded-full bg-lime ring-1 ring-forest/20" aria-hidden />
                {c.legend}
              </p>
              <div className="inline-flex rounded-full bg-[#F2F5F0] p-[3px]" role="group" aria-label={c.title}>
                {[false, true].map((mine) => (
                  <button
                    key={String(mine)}
                    type="button"
                    aria-pressed={onlyMine === mine}
                    onClick={() => setOnlyMine(mine)}
                    className={(onlyMine === mine ? "bg-forest text-white" : "text-muted hover:text-forest") + " rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-colors"}
                  >
                    {mine ? c.onlyMine : c.yearAll}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#E9F9DC] px-4 py-3 text-sm font-medium text-forest">
              <span>{c.noQuiz}</span>
              <Link href="/asistente" className="rounded-full bg-forest px-3 py-1.5 text-xs font-bold text-lime">{c.quiz}</Link>
            </div>
          )}

          <ol className="mt-5 space-y-3">
            {visible.map((e) => {
              const isNext = e.date === next?.date;
              const diff = Math.round((Date.parse(e.date) - Date.parse(today)) / 86400000);
              const countdown = diff === 0 ? c.today : diff === 1 ? c.tomorrow : c.inDays + " " + diff + " " + c.days;
              return (
                <li
                  key={e.date}
                  className={(isNext ? "border-forest bg-[#E9F9DC]" : "border-[#E2E8E4] bg-white") + " min-w-0 rounded-[20px] border p-4 sm:p-5"}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      {isNext ? (
                        <span className="mb-2 inline-flex rounded-full bg-forest px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-lime">
                          {userModels ? c.nextMine : c.next}
                        </span>
                      ) : null}
                      <h2 className={"font-extrabold tracking-[-0.02em] text-forest first-letter:uppercase " + (isNext ? "text-xl sm:text-2xl" : "text-base sm:text-lg")}>
                        <time dateTime={e.date}>{longDate(e.date, locale)}</time>
                      </h2>
                    </div>
                    <span className={(isNext ? "bg-lime text-forest" : "bg-[#F2F5F0] text-ink-soft") + " rounded-full px-2.5 py-1 text-xs font-bold"}>
                      {countdown}
                    </span>
                  </div>
                  {e.originalDates.length ? (
                    <p className="mt-2 text-xs font-medium text-ink-soft">
                      {e.originalDates.length === 1
                        ? c.moved + " " + formatDate(e.originalDates[0]) + " " + c.movedEnd
                        : c.original + " " + e.originalDates.map(formatDate).join(", ")}
                    </p>
                  ) : null}
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {e.models.map((m) => {
                      const status = userModels?.[m.id];
                      return (
                        <li key={m.id + m.period}>
                          <a
                            href={MODELO_LINKS[m.id]}
                            target="_blank"
                            rel="noreferrer"
                            className={(status ? "border-[#B9E99A] bg-lime-mist" : "border-[#E2E8E4] bg-[#F8FAF8]") + " flex h-full items-center gap-3 rounded-2xl border px-3 py-2.5 transition-colors hover:border-forest/40"}
                          >
                            <span className={(status ? "bg-lime" : "bg-white") + " tabular grid h-9 w-11 shrink-0 place-items-center rounded-xl border border-[#E2E8E4] text-sm font-extrabold text-forest"}>
                              {m.id}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13px] font-bold leading-snug text-forest">
                                {(names[m.id] ?? m.id).split(" · ").slice(1).join(" · ") || names[m.id]}
                              </span>
                              <span className="block text-xs font-medium text-muted">{m.period}</span>
                            </span>
                            {status ? (
                              <span className={(status === "revisar" ? "bg-[#FFF3D6] text-[#8A5A12]" : "bg-forest text-white") + " shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold"}>
                                {status === "revisar" ? c.review : "✓ " + c.mine}
                              </span>
                            ) : null}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-3 text-xs font-medium text-muted">
                    {today >= e.start ? c.open + " · " + c.until + " " + formatDate(e.date) : c.from + " " + formatDate(e.start)}
                  </p>
                </li>
              );
            })}
          </ol>
          {visible.length === 0 ? <p className="mt-5 text-sm text-muted">{c.empty}</p> : null}
          <div className="mt-6 space-y-2 text-xs leading-relaxed text-muted">
            <p>{c.note}</p>
            <a
              href="https://sede.agenciatributaria.gob.es/Sede/ayuda/calendario-contribuyente.html"
              target="_blank"
              rel="noreferrer"
              className="inline-block font-bold text-forest underline underline-offset-2"
            >
              {c.official}
            </a>
          </div>
        </>
      ) : null}
    </div>
  );
}
