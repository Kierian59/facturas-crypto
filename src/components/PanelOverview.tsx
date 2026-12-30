"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { DownloadInvoiceButton } from "@/components/DownloadInvoiceButton";
import { formatDate, invoiceBase, irpfAmount, round2 } from "@/lib/format";
import {
  cobradoEur,
  displayStatus,
  facturadoEur,
  inQuarterByCobro,
  inQuarterByIssue,
  quarterByIndex,
  quarterOf,
} from "@/lib/tax";
import { inQuarter, model130, MODEL130_IRPF_RATE, reverseChargeSummary, sumExpenses } from "@/lib/expenses";
import {
  clientZone,
  computePlan,
  isQuizComplete,
  normalizeAnswers,
  type ModeloId,
  type QuizAnswers,
} from "@/lib/tax-quiz";
import type { Locale } from "@/lib/i18n";

const QUIZ_KEY = "facturas-crypto-asistente-quiz-v1";

type Copy = {
  quarterLong: (q: number, y: number) => string;
  prevYear: string;
  nextYear: string;
  newInvoice: string;
  importInvoice: string;
  assistant: string;
  kpi: { billed: string; expenses: string; profit: string; models: string };
  kpiHint: { billed: (n: number) => string; expenses: string; profit: string; afterIrpf: (amount: string) => string; irpfTitle: (rate: number) => string; models: string; quiz: string };
  takeQuiz: string;
  recent: string;
  seeAll: string;
  emptyTitle: string;
  emptyBody: string;
  emptyQuarter: string;
  draft: string;
  modelsTitle: string;
  m303: string;
  m130: string;
  m349: string;
  ivaOut: string;
  rcDev: string;
  ivaIn: string;
  result: string;
  toRefund: string;
  ingresosYtd: string;
  gastosYtd: string;
  rendimiento: string;
  cuota20: string;
  previos: string;
  retenciones: string;
  euClients: string;
  euSuppliers: string;
  informative: string;
  until: string;
  ready: string;
  review: string;
  guide: string;
  upcoming: string;
  closed: string;
  note: string;
  otherModels: string;
  quizMissing: string;
  status: Record<string, string>;
};

const COPY: Record<Locale, Copy> = {
  es: {
    quarterLong: (q, y) => `${q}.${q === 1 || q === 3 ? "ᵉʳ" : ".º"} trimestre ${y}`.replace("1.ᵉʳ", "1.ᵉʳ"),
    prevYear: "Año anterior",
    nextYear: "Año siguiente",
    newInvoice: "+ Nueva factura",
    importInvoice: "Importar factura",
    assistant: "Asistente fiscal →",
    kpi: { billed: "Facturado este trimestre", expenses: "Gastos deducibles", profit: "Beneficio antes de impuestos", models: "Modelos este trimestre" },
    kpiHint: {
      billed: (n) => (n === 1 ? "1 factura emitida" : `${n} facturas emitidas`),
      expenses: "Gastos deducibles del trimestre",
      profit: "Facturado − gastos",
      afterIrpf: (amount) => "≈ " + amount + " tras IRPF estimado",
      irpfTitle: (rate) => "Beneficio del trimestre menos el IRPF estimado (" + rate + " %), el mismo tipo que el Modelo 130.",
      models: "Según tu quiz fiscal",
      quiz: "Haz el quiz para ver tus modelos",
    },
    takeQuiz: "Hacer el quiz",
    recent: "Últimas facturas",
    seeAll: "Ver todas →",
    emptyTitle: "Aún no tienes facturas",
    emptyBody: "Crea tu primera factura en EUR y aparecerá aquí con su estado y su PDF.",
    emptyQuarter: "No hay facturas emitidas en este trimestre.",
    draft: "Borrador",
    modelsTitle: "Tus modelos este trimestre",
    m303: "Modelo 303 · IVA",
    m130: "Modelo 130 · IRPF",
    m349: "Modelo 349 · Operaciones intracomunitarias",
    ivaOut: "IVA repercutido",
    rcDev: "IVA autoliquidado (inversión sujeto pasivo)",
    ivaIn: "IVA soportado deducible",
    result: "Resultado",
    toRefund: "Resultado a compensar / devolver",
    ingresosYtd: "Ingresos acumulados (año)",
    gastosYtd: "Gastos deducibles acumulados (año)",
    rendimiento: "Rendimiento neto acumulado",
    cuota20: "20 % del rendimiento neto",
    previos: "Pagos fraccionados anteriores",
    retenciones: "Retenciones IRPF soportadas (año)",
    euClients: "Base facturada a clientes UE",
    euSuppliers: "Base de proveedores UE",
    informative: "Declaración informativa",
    until: "Hasta el",
    ready: "Listo para presentar",
    review: "Revisar",
    guide: "Ver guía",
    upcoming: "En curso",
    closed: "Plazo cerrado",
    note: "Cifras orientativas calculadas con tus datos. Tú presentas en la sede de la AEAT.",
    otherModels: "También este trimestre",
    quizMissing: "Haz el quiz del asistente fiscal para saber qué modelos te tocan.",
    status: { brouillon: "Borrador", emise: "Emitida", cobrada: "Cobrada", en_retard: "Vencida" },
  },
  fr: {
    quarterLong: (q, y) => `${q === 1 ? "1ᵉʳ" : `${q}ᵉ`} trimestre ${y}`,
    prevYear: "Année précédente",
    nextYear: "Année suivante",
    newInvoice: "+ Nouvelle facture",
    importInvoice: "Importer une facture",
    assistant: "Assistant fiscal →",
    kpi: { billed: "Facturé ce trimestre", expenses: "Dépenses déductibles", profit: "Bénéfice avant impôts", models: "Modèles ce trimestre" },
    kpiHint: {
      billed: (n) => (n === 1 ? "1 facture émise" : `${n} factures émises`),
      expenses: "Dépenses déductibles du trimestre",
      profit: "Facturé − dépenses",
      afterIrpf: (amount) => "≈ " + amount + " après IRPF estimé",
      irpfTitle: (rate) => "Bénéfice du trimestre moins l'IRPF estimé (" + rate + " %), le même taux que le Modelo 130.",
      models: "Selon ton quiz fiscal",
      quiz: "Fais le quiz pour voir tes modèles",
    },
    takeQuiz: "Faire le quiz",
    recent: "Dernières factures",
    seeAll: "Tout voir →",
    emptyTitle: "Tu n'as pas encore de facture",
    emptyBody: "Crée ta première facture en EUR : elle apparaîtra ici avec son statut et son PDF.",
    emptyQuarter: "Aucune facture émise ce trimestre.",
    draft: "Brouillon",
    modelsTitle: "Tes modèles ce trimestre",
    m303: "Modelo 303 · TVA",
    m130: "Modelo 130 · IRPF",
    m349: "Modelo 349 · Opérations intracommunautaires",
    ivaOut: "TVA collectée",
    rcDev: "TVA autoliquidée (autoliquidation)",
    ivaIn: "TVA déductible",
    result: "Résultat",
    toRefund: "Résultat à compenser / rembourser",
    ingresosYtd: "Revenus cumulés (année)",
    gastosYtd: "Dépenses déductibles cumulées (année)",
    rendimiento: "Rendement net cumulé",
    cuota20: "20 % du rendement net",
    previos: "Acomptes précédents",
    retenciones: "Retenues IRPF subies (année)",
    euClients: "Base facturée à des clients UE",
    euSuppliers: "Base des fournisseurs UE",
    informative: "Déclaration informative",
    until: "Jusqu'au",
    ready: "Prêt à déposer",
    review: "À vérifier",
    guide: "Voir le guide",
    upcoming: "En cours",
    closed: "Délai terminé",
    note: "Chiffres indicatifs calculés à partir de tes données. Tu déposes sur le site de l'AEAT.",
    otherModels: "Aussi ce trimestre",
    quizMissing: "Fais le quiz de l'assistant fiscal pour savoir quels modèles te concernent.",
    status: { brouillon: "Brouillon", emise: "Émise", cobrada: "Cobrada", en_retard: "En retard" },
  },
};

function eur(n: number, locale: Locale): string {
  if (!Number.isFinite(n)) return "—";
  const tag = locale === "fr" ? "fr-FR" : "es-ES";
  return new Intl.NumberFormat(tag, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: "always",
  } as Intl.NumberFormatOptions).format(n);
}

function quarterLabel(q: number, y: number, locale: Locale): string {
  if (locale === "fr") return `${q === 1 ? "1ᵉʳ" : `${q}ᵉ`} trimestre ${y}`;
  return `${q}.º trimestre ${y}`.replace("1.º", "1.ᵉʳ").replace("3.º", "3.ᵉʳ");
}

/** Fecha límite legal de presentación: 20 abr / 20 jul / 20 oct / 30 ene (el 4T del 303 y del 130 termina el 30 de enero). */
function dueLabel(windowEnd: string): string {
  return formatDate(windowEnd).slice(0, 5);
}

function PdfGlyph() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M5.5 2.5h6l3 3v12h-9z" strokeLinejoin="round" />
      <path d="M11.5 2.5v3h3" strokeLinejoin="round" />
      <path d="M7.5 11h5M7.5 13.5h3.5" strokeLinecap="round" />
    </svg>
  );
}

function StatusPill({ status, c }: { status: string; c: Copy }) {
  const cls =
    status === "cobrada"
      ? "bg-[#E9F9DC] text-[#163300]"
      : status === "emise"
        ? "bg-[#FFF3D6] text-[#8A5A12]"
        : status === "en_retard"
          ? "bg-[#f4d9d4] text-danger"
          : "bg-[#F2F5F0] text-ink-soft";
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cls}`}>
      {c.status[status] ?? status}
    </span>
  );
}

export function PanelOverview() {
  const { invoices, clients, expenses, settings, ready } = useStore();
  const locale: Locale = settings.locale === "fr" ? "fr" : "es";
  const c = COPY[locale];
  const today = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);
  const current = quarterOf(today, locale);
  const [year, setYear] = useState(current.year);
  const [q, setQ] = useState<1 | 2 | 3 | 4>(current.q);
  const quarter = quarterByIndex(year, q, locale);

  const [quiz, setQuiz] = useState<{ answers: QuizAnswers; done: boolean } | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(QUIZ_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as { answers?: Partial<QuizAnswers>; done?: boolean };
      const answers = normalizeAnswers(p.answers);
      setQuiz({ answers, done: !!p.done && isQuizComplete(answers) });
    } catch {
      /* ignore */
    }
  }, []);

  const clientName = (id: string) => clients.find((cl) => cl.id === id)?.brand ?? "—";

  const data = useMemo(() => {
    const issued = invoices.filter((i) => inQuarterByIssue(i, quarter));
    const billed = round2(issued.reduce((s, i) => s + invoiceBase(i.items), 0));
    const qExp = expenses.filter((e) => inQuarter(e, quarter));
    const gastos = sumExpenses(qExp).deductible;
    const profit = round2(billed - gastos);

    // IVA repercutido: solo si la factura lleva un tipo de IVA (emisores fuera de España); si no, 0 (no sujeta / inversión).
    const ivaOut = round2(
      issued.reduce((s, i) => s + (typeof i.vatRate === "number" && i.vatRate > 0 ? invoiceBase(i.items) * (i.vatRate / 100) : 0), 0),
    );
    const rc = reverseChargeSummary(qExp);
    const rcDev = round2(rc.ueDevengado + rc.noUeDevengado);
    const ivaIn = sumExpenses(qExp).ivaDeductible;
    const res303 = round2(ivaOut + rcDev - ivaIn);

    const m = model130(invoices, expenses, year, q);
    const retenciones = round2(
      invoices
        .filter((i) => inQuarterByCobro(i, { ...quarter, start: `${year}-01-01` }) && i.irpfRate > 0)
        .reduce((s, i) => s + irpfAmount(invoiceBase(i.items), i.irpfRate), 0),
    );
    const res130 = round2(Math.max(0, m.aIngresar - retenciones));

    const euClientsBase = round2(
      issued
        .filter((i) => {
          const cl = clients.find((x) => x.id === i.clientId);
          return cl ? clientZone(cl) === "UE" : false;
        })
        .reduce((s, i) => s + invoiceBase(i.items), 0),
    );

    const list = invoices
      .filter((i) => i.status === "brouillon" || (i.issueDate >= quarter.start && i.issueDate <= quarter.end))
      .sort((a, b) => (b.issueDate || b.createdAt).localeCompare(a.issueDate || a.createdAt) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);

    return { issuedCount: issued.length, billed, gastos, profit, ivaOut, rcDev, ivaIn, res303, m, retenciones, res130, euClientsBase, euSuppliersBase: rc.ueBase, list, cobrado: round2(invoices.filter((i) => inQuarterByCobro(i, quarter)).reduce((s, i) => s + cobradoEur(i), 0)) };
  }, [invoices, expenses, clients, quarter, year, q]);

  const plan = quiz?.done ? computePlan(quiz.answers) : null;
  const quarterly = plan?.trimestrales ?? null;
  const has = (id: ModeloId) => !quarterly || quarterly.some((m) => m.id === id);
  const statusOf = (id: ModeloId) => quarterly?.find((m) => m.id === id)?.status ?? "obligatorio";
  const modelIds = quarterly ? quarterly.map((m) => m.id) : [];
  const others = quarterly ? quarterly.filter((m) => m.id !== "303" && m.id !== "130" && m.id !== "349") : [];

  const periodState: "ready" | "upcoming" | "closed" =
    today > quarter.windowEnd ? "closed" : today >= quarter.end ? "ready" : "upcoming";

  function badge(id: ModeloId) {
    const review = statusOf(id) === "revisar";
    const label = review ? c.review : periodState === "ready" ? c.ready : periodState === "closed" ? c.closed : c.upcoming;
    const cls = review
      ? "bg-[#FFF3D6] text-[#8A5A12]"
      : periodState === "ready"
        ? "bg-lime text-forest"
        : "bg-[#F2F5F0] text-ink-soft";
    return (
      <Link
        href="/asistente"
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-opacity hover:opacity-80 ${cls}`}
      >
        {!review && periodState === "ready" ? (
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M3.5 8.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
        {label}
      </Link>
    );
  }

  const Row = ({ label, value }: { label: string; value: string }) => (
    <div className="flex items-baseline justify-between gap-3">
      <dt>{label}</dt>
      <dd className="tabular shrink-0 font-bold text-forest">{value}</dd>
    </div>
  );

  const cardCls = "rounded-2xl bg-[#F8FAF8] p-3.5 sm:p-4";
  const totalRow = "mt-2.5 flex flex-wrap items-baseline justify-between gap-2 border-t border-[#E2E8E4] pt-2.5";

  const years = useMemo(() => {
    const ys = new Set<number>([current.year, current.year - 1, year]);
    invoices.forEach((i) => {
      const y = Number((i.issueDate || "").slice(0, 4));
      if (y > 2000) ys.add(y);
    });
    return [...ys].sort((a, b) => a - b);
  }, [invoices, current.year, year]);
  const minYear = years[0];
  const maxYear = Math.max(current.year, years[years.length - 1]);

  const kpis: { label: string; value: string; hint: React.ReactNode; accent?: boolean; title?: string }[] = [
    { label: c.kpi.billed, value: eur(data.billed, locale), hint: c.kpiHint.billed(data.issuedCount) },
    { label: c.kpi.expenses, value: eur(data.gastos, locale), hint: c.kpiHint.expenses },
    { label: c.kpi.profit, value: eur(data.profit, locale), hint: c.kpiHint.profit, accent: true,
      ...(data.profit > 0 ? {
        hint: c.kpiHint.afterIrpf(eur(round2(data.profit - round2(data.profit * MODEL130_IRPF_RATE)), locale)),
        title: c.kpiHint.irpfTitle(Math.round(MODEL130_IRPF_RATE * 100)),
      } : {}) },
    {
      label: c.kpi.models,
      value: quarterly ? (modelIds.length ? modelIds.join(" · ") : "—") : "—",
      hint: quarterly ? (
        c.kpiHint.models
      ) : (
        <Link href="/asistente" className="font-bold text-forest underline underline-offset-2">
          {c.kpiHint.quiz} →
        </Link>
      ),
    },
  ];

  const noInvoices = ready && invoices.length === 0;

  return (
    <div className="min-w-0">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            {settings.nombre || "SINFISCA"}
          </p>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-forest sm:text-[28px]">
            {quarterLabel(q, year, locale)}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/asistente" className="text-[13px] font-bold text-forest underline-offset-2 hover:underline">
            {c.assistant}
          </Link>
          <Link
            href="/facturas/nouvelle"
            className="inline-flex items-center justify-center rounded-full bg-lime px-4 py-2.5 text-sm font-bold text-forest transition-colors hover:bg-lime-hover"
          >
            {c.newInvoice}
          </Link>
          <Link
            href="/facturas/importar"
            className="inline-flex items-center justify-center rounded-full border border-[#E2E8E4] bg-white px-4 py-2.5 text-sm font-bold text-forest transition-colors hover:bg-[#F2F5F0]"
          >
            {c.importInvoice}
          </Link>
        </div>
      </div>

      {/* quarter selector */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center rounded-full bg-[#F2F5F0] p-[3px]">
          <button
            type="button"
            aria-label={c.prevYear}
            disabled={year <= minYear}
            onClick={() => setYear(year - 1)}
            className="rounded-full px-2 py-1 text-sm font-bold text-muted hover:text-forest disabled:opacity-30"
          >
            ‹
          </button>
          <span className="tabular px-1 text-[12.5px] font-extrabold text-forest">{year}</span>
          <button
            type="button"
            aria-label={c.nextYear}
            disabled={year >= maxYear}
            onClick={() => setYear(year + 1)}
            className="rounded-full px-2 py-1 text-sm font-bold text-muted hover:text-forest disabled:opacity-30"
          >
            ›
          </button>
        </div>
        <div className="inline-flex rounded-full bg-[#F2F5F0] p-[3px]" role="group" aria-label="T1 – T4">
          {([1, 2, 3, 4] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={q === k}
              onClick={() => setQ(k)}
              className={`tabular rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-colors ${
                q === k ? "bg-forest text-white" : "text-muted hover:text-forest"
              }`}
            >
              T{k}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className={`min-w-0 rounded-2xl border border-[#E2E8E4] p-3 sm:p-4 ${k.accent ? "bg-[#E9F9DC]" : "bg-white"}`}
          >
            <p className="text-[10.5px] font-bold uppercase leading-tight tracking-[0.1em] text-muted sm:text-[11px]">{k.label}</p>
            <p className="tabular mt-1.5 truncate text-[17px] font-extrabold leading-tight tracking-[-0.02em] text-forest sm:text-[22px]">
              {k.value}
            </p>
            <p title={k.title} className="mt-1 text-[11px] font-medium leading-snug text-muted sm:text-xs">{k.hint}</p>
          </div>
        ))}
      </div>

      {/* two columns */}
      <div className="mt-3 grid gap-3 sm:mt-4 lg:grid-cols-[1.15fr_1fr]">
        {/* invoices */}
        <section className="min-w-0 rounded-[20px] border border-[#E2E8E4] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-extrabold tracking-[-0.02em] text-forest sm:text-base">{c.recent}</h2>
            <Link href="/facturas" className="text-xs font-bold text-muted hover:text-forest">
              {c.seeAll}
            </Link>
          </div>
          {noInvoices ? (
            <div className="mt-4 rounded-2xl bg-[#F8FAF8] px-4 py-8 text-center">
              <p className="text-[15px] font-extrabold text-forest">{c.emptyTitle}</p>
              <p className="mx-auto mt-1 max-w-xs text-sm font-medium text-muted">{c.emptyBody}</p>
              <Link
                href="/facturas/nouvelle"
                className="mt-4 inline-flex items-center justify-center rounded-full bg-lime px-4 py-2.5 text-sm font-bold text-forest transition-colors hover:bg-lime-hover"
              >
                {c.newInvoice}
              </Link>
            </div>
          ) : data.list.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-[#F8FAF8] px-4 py-6 text-center text-sm font-medium text-muted">{c.emptyQuarter}</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#E2E8E4]">
              {data.list.map((inv) => {
                const st = displayStatus(inv, today);
                const concept = inv.items.find((it) => it.description)?.description ?? "";
                const amount = inv.status === "cobrada" && inv.payment ? cobradoEur(inv) : facturadoEur(inv);
                return (
                  <li key={inv.id} className="flex items-center gap-2 py-2.5 sm:gap-3">
                    <Link href={`/facturas/${inv.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl hover:opacity-80">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#F2F5F0] text-forest">
                        <PdfGlyph />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-bold text-forest">
                          <span className="tabular">{inv.number ?? c.draft}</span> · {clientName(inv.clientId)}
                        </span>
                        <span className="block truncate text-xs font-medium text-muted">
                          {[concept, formatDate(inv.issueDate)].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
                        <span className="tabular text-[13.5px] font-extrabold text-forest">{eur(amount, locale)}</span>
                        <StatusPill status={st} c={c} />
                      </span>
                    </Link>
                    {inv.status !== "brouillon" ? (
                      <DownloadInvoiceButton invoice={inv} className="!px-2" />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* models */}
        <section className="min-w-0 rounded-[20px] border border-[#E2E8E4] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-extrabold tracking-[-0.02em] text-forest sm:text-base">{c.modelsTitle}</h2>
            <Link href="/asistente" className="text-xs font-bold text-muted hover:text-forest">
              {c.guide} →
            </Link>
          </div>
          {!quarterly ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#E9F9DC] px-3.5 py-3 text-[13px] font-medium text-forest">
              <span>{c.quizMissing}</span>
              <Link href="/asistente" className="rounded-full bg-forest px-3 py-1 text-xs font-bold text-lime">
                {c.takeQuiz}
              </Link>
            </div>
          ) : null}
          <div className="mt-3 grid gap-3">
            {has("303") ? (
              <div className={cardCls}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13.5px] font-extrabold text-forest">{c.m303}</p>
                  {badge("303")}
                </div>
                <dl className="mt-2.5 space-y-1 text-[12.5px] font-medium text-muted">
                  <Row label={c.ivaOut} value={eur(data.ivaOut, locale)} />
                  {data.rcDev > 0 ? <Row label={c.rcDev} value={eur(data.rcDev, locale)} /> : null}
                  <Row label={c.ivaIn} value={eur(data.ivaIn, locale)} />
                </dl>
                <div className={totalRow}>
                  <span className="text-xs font-semibold text-muted">
                    {data.res303 < 0 ? c.toRefund : c.result} · <span className="tabular">{c.until} {dueLabel(quarter.windowEnd)}</span>
                  </span>
                  <span className="tabular text-lg font-extrabold tracking-[-0.02em] text-forest">{eur(data.res303, locale)}</span>
                </div>
              </div>
            ) : null}

            {has("130") ? (
              <div className={cardCls}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13.5px] font-extrabold text-forest">{c.m130}</p>
                  {badge("130")}
                </div>
                <dl className="mt-2.5 space-y-1 text-[12.5px] font-medium text-muted">
                  <Row label={c.rendimiento} value={eur(data.m.rendimientoYtd, locale)} />
                  <Row label={c.cuota20} value={eur(data.m.cuota20, locale)} />
                  {data.m.previousPayments > 0 ? <Row label={c.previos} value={`− ${eur(data.m.previousPayments, locale)}`} /> : null}
                  {data.retenciones > 0 ? <Row label={c.retenciones} value={`− ${eur(data.retenciones, locale)}`} /> : null}
                </dl>
                <div className={totalRow}>
                  <span className="text-xs font-semibold text-muted">
                    {c.result} · <span className="tabular">{c.until} {dueLabel(quarter.windowEnd)}</span>
                  </span>
                  <span className="tabular text-lg font-extrabold tracking-[-0.02em] text-forest">{eur(data.res130, locale)}</span>
                </div>
              </div>
            ) : null}

            {quarterly && has("349") ? (
              <div className={cardCls}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13.5px] font-extrabold text-forest">{c.m349}</p>
                  {badge("349")}
                </div>
                <dl className="mt-2.5 space-y-1 text-[12.5px] font-medium text-muted">
                  <Row label={c.euClients} value={eur(data.euClientsBase, locale)} />
                  {data.euSuppliersBase > 0 ? <Row label={c.euSuppliers} value={eur(data.euSuppliersBase, locale)} /> : null}
                </dl>
                <div className={totalRow}>
                  <span className="text-xs font-semibold text-muted">
                    {c.informative} · <span className="tabular">{c.until} {dueLabel(quarter.windowEnd)}</span>
                  </span>
                  <span className="tabular text-lg font-extrabold tracking-[-0.02em] text-forest">
                    {eur(round2(data.euClientsBase + data.euSuppliersBase), locale)}
                  </span>
                </div>
              </div>
            ) : null}

            {others.length ? (
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
                <span>{c.otherModels}:</span>
                {others.map((m) => (
                  <Link key={m.id} href="/asistente" className="rounded-full bg-[#F2F5F0] px-2.5 py-1 font-bold text-forest">
                    Modelo {m.id}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
          <p className="mt-3 text-[11.5px] font-medium leading-snug text-muted">{c.note}</p>
        </section>
      </div>
    </div>
  );
}
