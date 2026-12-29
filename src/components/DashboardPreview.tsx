"use client";

import { useState } from "react";
import { SinfiscaMark } from "@/components/SinfiscaMark";
import { MODEL130_IRPF_RATE } from "@/lib/expenses";
import { round2 } from "@/lib/format";

export type PreviewLang = "es" | "en" | "fr";
type Tab = "overview" | "invoices" | "models";
type Quarter = "t4" | "t3";

type Invoice = { num: string; client: string; concept: string; amount: number; status: "paid" | "issued" };

type QuarterData = {
  billed: number;
  expenses: number;
  profit: number;
  ivaOut: number;
  ivaIn: number;
  ivaDue: number;
  irpf: number;
  invoices: Invoice[];
};

const DATA: Record<Quarter, QuarterData> = {
  t4: {
    billed: 12450,
    expenses: 1820,
    profit: 10630,
    ivaOut: 2614.5,
    ivaIn: 382.2,
    ivaDue: 2232.3,
    irpf: 2126,
    invoices: [
      { num: "2026-042", client: "Studio Norte S.L.", concept: "uxui", amount: 3200, status: "paid" },
      { num: "2026-041", client: "Vertex Digital", concept: "consulting", amount: 4500, status: "paid" },
      { num: "2026-040", client: "Agencia Brava", concept: "web", amount: 2950, status: "paid" },
      { num: "2026-039", client: "Lumina Labs", concept: "retainer", amount: 1800, status: "issued" },
    ],
  },
  t3: {
    billed: 9870,
    expenses: 1540,
    profit: 8330,
    ivaOut: 2072.7,
    ivaIn: 323.4,
    ivaDue: 1749.3,
    irpf: 1666,
    invoices: [
      { num: "2026-038", client: "Lumina Labs", concept: "retainer", amount: 1800, status: "paid" },
      { num: "2026-037", client: "Nébula Studio", concept: "branding", amount: 2400, status: "paid" },
      { num: "2026-036", client: "Vertex Digital", concept: "consulting", amount: 3870, status: "paid" },
      { num: "2026-035", client: "Studio Norte S.L.", concept: "uxui", amount: 1800, status: "paid" },
    ],
  },
};

type Copy = {
  kicker: string;
  title: string;
  sub: string;
  sample: string;
  nav: [string, string, string, string, string];
  tabs: Record<Tab, string>;
  quarters: Record<Quarter, string>;
  quarterLong: Record<Quarter, string>;
  kpi: { billed: string; expenses: string; profit: string; models: string };
  kpiHint: { billed: string; expenses: string; profit: string; afterIrpf: (amount: string) => string; irpfTitle: (rate: number) => string; models: string };
  recent: string;
  seeAll: string;
  concepts: Record<string, string>;
  paid: string;
  issued: string;
  pdf: string;
  modelsTitle: string;
  m303: string;
  m130: string;
  ivaOut: string;
  ivaIn: string;
  result: string;
  netProfit: string;
  irpfRate: string;
  due: Record<Quarter, string>;
  ready: string;
  note: string;
};

const COPY: Record<PreviewLang, Copy> = {
  es: {
    kicker: "Vista previa del producto",
    title: "Así se ve tu trimestre en SINFISCA",
    sub: "Facturas, gastos, beneficio y los modelos de Hacienda con sus cifras, todo en un mismo panel.",
    sample: "Datos de ejemplo",
    nav: ["Panel", "Facturas", "Gastos", "Asistente fiscal", "Clientes"],
    tabs: { overview: "Resumen", invoices: "Facturas", models: "Modelos" },
    quarters: { t4: "T4 2026", t3: "T3 2026" },
    quarterLong: { t4: "4.º trimestre 2026", t3: "3.er trimestre 2026" },
    kpi: { billed: "Facturado este trimestre", expenses: "Gastos deducibles", profit: "Beneficio antes de impuestos", models: "Modelos listos" },
    kpiHint: { billed: "4 facturas emitidas", expenses: "Con justificante guardado", profit: "Ingresos − gastos",
      afterIrpf: (amount) => "≈ " + amount + " tras IRPF estimado",
      irpfTitle: (rate) => "Beneficio del trimestre menos el IRPF estimado (" + rate + " %), el mismo tipo que el Modelo 130.", models: "IVA · IRPF" },
    recent: "Últimas facturas",
    seeAll: "Ver todas",
    concepts: { uxui: "Diseño UX/UI", consulting: "Consultoría producto", web: "Desarrollo web", retainer: "Retainer mensual", branding: "Identidad de marca" },
    paid: "Cobrada",
    issued: "Emitida",
    pdf: "PDF",
    modelsTitle: "Tus modelos este trimestre",
    m303: "Modelo 303 · IVA",
    m130: "Modelo 130 · IRPF",
    ivaOut: "IVA repercutido",
    ivaIn: "IVA soportado deducible",
    result: "Resultado a ingresar",
    netProfit: "Rendimiento neto",
    irpfRate: "20 % del rendimiento neto",
    due: { t4: "Hasta el 20 ene", t3: "Hasta el 20 oct" },
    ready: "Listo para presentar",
    note: "Cifras orientativas calculadas con tus datos. Tú presentas en la sede de la AEAT.",
  },
  en: {
    kicker: "Product preview",
    title: "This is what your quarter looks like in SINFISCA",
    sub: "Invoices, expenses, profit and your Hacienda forms with their figures, all in one dashboard.",
    sample: "Sample data",
    nav: ["Dashboard", "Invoices", "Expenses", "Tax assistant", "Clients"],
    tabs: { overview: "Overview", invoices: "Invoices", models: "Forms" },
    quarters: { t4: "Q4 2026", t3: "Q3 2026" },
    quarterLong: { t4: "Q4 2026", t3: "Q3 2026" },
    kpi: { billed: "Invoiced this quarter", expenses: "Deductible expenses", profit: "Profit before tax", models: "Forms ready" },
    kpiHint: { billed: "4 invoices issued", expenses: "Receipts saved", profit: "Income − expenses",
      afterIrpf: (amount) => "≈ " + amount + " after estimated IRPF",
      irpfTitle: (rate) => "Quarterly profit minus estimated IRPF (" + rate + "%), the same rate as Modelo 130.", models: "VAT · IRPF" },
    recent: "Latest invoices",
    seeAll: "See all",
    concepts: { uxui: "UX/UI design", consulting: "Product consulting", web: "Web development", retainer: "Monthly retainer", branding: "Brand identity" },
    paid: "Paid",
    issued: "Issued",
    pdf: "PDF",
    modelsTitle: "Your forms this quarter",
    m303: "Modelo 303 · VAT",
    m130: "Modelo 130 · IRPF",
    ivaOut: "VAT charged",
    ivaIn: "Deductible VAT paid",
    result: "Amount to pay",
    netProfit: "Net income",
    irpfRate: "20% of net income",
    due: { t4: "Due by 20 Jan", t3: "Due by 20 Oct" },
    ready: "Ready to file",
    note: "Indicative figures calculated from your data. You file on the AEAT website.",
  },
  fr: {
    kicker: "Aperçu du produit",
    title: "Voici à quoi ressemble ton trimestre dans SINFISCA",
    sub: "Factures, dépenses, bénéfice et les modèles de Hacienda avec leurs chiffres, dans un seul tableau de bord.",
    sample: "Données d'exemple",
    nav: ["Tableau", "Facturas", "Dépenses", "Assistant fiscal", "Clients"],
    tabs: { overview: "Résumé", invoices: "Factures", models: "Modèles" },
    quarters: { t4: "T4 2026", t3: "T3 2026" },
    quarterLong: { t4: "4e trimestre 2026", t3: "3e trimestre 2026" },
    kpi: { billed: "Facturé ce trimestre", expenses: "Dépenses déductibles", profit: "Bénéfice avant impôts", models: "Modèles prêts" },
    kpiHint: { billed: "4 factures émises", expenses: "Justificatifs enregistrés", profit: "Revenus − dépenses",
      afterIrpf: (amount) => "≈ " + amount + " après IRPF estimé",
      irpfTitle: (rate) => "Bénéfice du trimestre moins l'IRPF estimé (" + rate + " %), le même taux que le Modelo 130.", models: "TVA · IRPF" },
    recent: "Dernières factures",
    seeAll: "Tout voir",
    concepts: { uxui: "Design UX/UI", consulting: "Conseil produit", web: "Développement web", retainer: "Retainer mensuel", branding: "Identité de marque" },
    paid: "Encaissée",
    issued: "Émise",
    pdf: "PDF",
    modelsTitle: "Tes modèles ce trimestre",
    m303: "Modelo 303 · TVA",
    m130: "Modelo 130 · IRPF",
    ivaOut: "TVA collectée",
    ivaIn: "TVA déductible",
    result: "Résultat à payer",
    netProfit: "Rendement net",
    irpfRate: "20 % du rendement net",
    due: { t4: "Jusqu'au 20 janv.", t3: "Jusqu'au 20 oct." },
    ready: "Prêt à déposer",
    note: "Chiffres indicatifs calculés à partir de tes données. Tu déposes sur le site de l'AEAT.",
  },
};

function money(n: number, lang: PreviewLang): string {
  const tag = lang === "en" ? "en-IE" : lang === "fr" ? "fr-FR" : "es-ES";
  return new Intl.NumberFormat(tag, { style: "currency", currency: "EUR", minimumFractionDigits: 2, useGrouping: "always" }).format(n);
}

function PdfIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M5.5 2.5h6l3 3v12h-9z" strokeLinejoin="round" />
      <path d="M11.5 2.5v3h3" strokeLinejoin="round" />
      <path d="M7.5 11h5M7.5 13.5h3.5" strokeLinecap="round" />
    </svg>
  );
}

function StatusPill({ status, c }: { status: Invoice["status"]; c: Copy }) {
  const paid = status === "paid";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
        paid ? "bg-[#E9F9DC] text-[#163300]" : "bg-[#FFF3D6] text-[#8A5A12]"
      }`}
    >
      {paid ? c.paid : c.issued}
    </span>
  );
}

function Invoices({ q, c, lang }: { q: QuarterData; c: Copy; lang: PreviewLang }) {
  return (
    <div className="min-w-0 rounded-[20px] border border-[#E2E8E4] bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-[15px] font-extrabold tracking-[-0.02em] text-forest sm:text-base">{c.recent}</h4>
        <span className="text-xs font-bold text-muted">{c.seeAll} →</span>
      </div>
      <ul className="mt-3 divide-y divide-[#E2E8E4]">
        {q.invoices.map((inv) => (
          <li key={inv.num} className="flex items-center gap-3 py-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#F2F5F0] text-forest">
              <PdfIcon />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-bold text-forest">
                <span className="tabular">{inv.num}</span> · {inv.client}
              </p>
              <p className="truncate text-xs font-medium text-muted">{c.concepts[inv.concept]}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
              <span className="tabular text-[13.5px] font-extrabold text-forest">{money(inv.amount, lang)}</span>
              <StatusPill status={inv.status} c={c} />
            </div>
            <span className="sr-only">{c.pdf}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Models({ q, quarter, c, lang }: { q: QuarterData; quarter: Quarter; c: Copy; lang: PreviewLang }) {
  const cards = [
    {
      title: c.m303,
      rows: [
        [c.ivaOut, money(q.ivaOut, lang)],
        [c.ivaIn, money(q.ivaIn, lang)],
      ],
      result: money(q.ivaDue, lang),
    },
    {
      title: c.m130,
      rows: [
        [c.netProfit, money(q.profit, lang)],
        [c.irpfRate, ""],
      ],
      result: money(q.irpf, lang),
    },
  ];
  return (
    <div className="min-w-0 rounded-[20px] border border-[#E2E8E4] bg-white p-4 sm:p-5">
      <h4 className="text-[15px] font-extrabold tracking-[-0.02em] text-forest sm:text-base">{c.modelsTitle}</h4>
      <div className="mt-3 grid gap-3">
        {cards.map((m) => (
          <div key={m.title} className="rounded-2xl bg-[#F8FAF8] p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13.5px] font-extrabold text-forest">{m.title}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2.5 py-0.5 text-[11px] font-bold text-forest">
                <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                  <path d="M3.5 8.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {c.ready}
              </span>
            </div>
            <dl className="mt-2.5 space-y-1 text-[12.5px] font-medium text-muted">
              {m.rows.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3">
                  <dt>{k}</dt>
                  <dd className="tabular font-bold text-forest">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2 border-t border-[#E2E8E4] pt-2.5">
              <span className="text-xs font-semibold text-muted">
                {c.result} · <span className="tabular">{c.due[quarter]}</span>
              </span>
              <span className="tabular text-lg font-extrabold tracking-[-0.02em] text-forest">{m.result}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11.5px] font-medium leading-snug text-muted">{c.note}</p>
    </div>
  );
}

export function DashboardPreview({ lang }: { lang: PreviewLang }) {
  const c = COPY[lang];
  const [tab, setTab] = useState<Tab>("overview");
  const [quarter, setQuarter] = useState<Quarter>("t4");
  const q = DATA[quarter];

  const kpis = [
    { label: c.kpi.billed, value: money(q.billed, lang), hint: c.kpiHint.billed },
    { label: c.kpi.expenses, value: money(q.expenses, lang), hint: c.kpiHint.expenses },
    { label: c.kpi.profit, value: money(q.profit, lang),
      hint: q.profit > 0 ? c.kpiHint.afterIrpf(money(round2(q.profit - round2(q.profit * MODEL130_IRPF_RATE)), lang)) : c.kpiHint.profit },
    { label: c.kpi.models, value: "303 · 130", hint: c.kpiHint.models },
  ];

  return (
    <section id="vista-previa" className="mx-auto max-w-[1200px] px-4 pb-16 pt-4 md:px-8 md:pb-24">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-muted">{c.kicker}</p>
        <h2 className="mt-3 text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-forest md:text-[2.6rem]">{c.title}</h2>
        <p className="mt-3 text-base font-medium text-ink-soft">{c.sub}</p>
      </div>

      <div className="mt-8 overflow-hidden rounded-[22px] border border-[#E2E8E4] bg-white shadow-[0_24px_60px_-30px_rgba(22,51,0,0.35)] md:mt-10 md:rounded-[28px]">
        {/* browser bar */}
        <div className="flex items-center gap-3 border-b border-[#E2E8E4] bg-[#F8FAF8] px-3 py-2.5 sm:px-4">
          <div className="flex shrink-0 gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-[#D8E0DC]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#D8E0DC]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#D8E0DC]" />
          </div>
          <div className="mx-auto flex min-w-0 max-w-[320px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E2E8E4] bg-white px-3 py-1 text-[12px] font-semibold text-muted">
            <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
              <path d="M5.5 7V5a2.5 2.5 0 015 0v2" />
            </svg>
            <span className="truncate">sinfisca.es/panel</span>
          </div>
          <span className="hidden w-[46px] shrink-0 sm:block" aria-hidden />
        </div>

        <div className="grid md:grid-cols-[176px_1fr]">
          {/* mini sidebar */}
          <aside className="hidden border-r border-[#E2E8E4] bg-[#F8FAF8] px-3 py-4 md:block" aria-hidden>
            <div className="flex items-center gap-2 px-1.5">
              <SinfiscaMark size={28} />
              <span className="text-[13px] font-extrabold tracking-[0.04em] text-forest">SINFISCA</span>
            </div>
            <ul className="mt-5 space-y-1">
              {c.nav.map((n, i) => (
                <li
                  key={n}
                  className={`rounded-xl px-2.5 py-2 text-[12.5px] font-bold ${i === 0 ? "bg-lime text-forest" : "text-muted"}`}
                >
                  {n}
                </li>
              ))}
            </ul>
          </aside>

          {/* main */}
          <div className="min-w-0 bg-white p-3 sm:p-5 lg:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <SinfiscaMark size={24} className="md:hidden" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{c.quarterLong[quarter]}</p>
                  <p className="text-lg font-extrabold tracking-[-0.025em] text-forest sm:text-xl">{c.nav[0]}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#B9C4B2] bg-white px-2.5 py-1 text-[11px] font-bold text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden />
                {c.sample}
              </span>
            </div>

            {/* controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-full bg-[#F2F5F0] p-[3px]" role="tablist">
                {(Object.keys(c.tabs) as Tab[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={`rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-colors sm:px-4 ${
                      tab === t ? "bg-forest text-white" : "text-muted hover:text-forest"
                    }`}
                  >
                    {c.tabs[t]}
                  </button>
                ))}
              </div>
              <div className="inline-flex rounded-full bg-[#F2F5F0] p-[3px]">
                {(["t4", "t3"] as Quarter[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={quarter === k}
                    onClick={() => setQuarter(k)}
                    className={`tabular rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-colors ${
                      quarter === k ? "bg-white text-forest shadow-sm" : "text-muted hover:text-forest"
                    }`}
                  >
                    {c.quarters[k]}
                  </button>
                ))}
              </div>
            </div>

            {/* KPIs */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              {kpis.map((k, i) => (
                <div key={k.label} className={`min-w-0 rounded-2xl border border-[#E2E8E4] p-3 sm:p-4 ${i === 2 ? "bg-[#E9F9DC]" : "bg-white"}`}>
                  <p className="text-[10.5px] font-bold uppercase leading-tight tracking-[0.1em] text-muted sm:text-[11px]">{k.label}</p>
                  <p className="tabular mt-1.5 truncate text-[17px] font-extrabold leading-tight tracking-[-0.02em] text-forest sm:text-[22px]">{k.value}</p>
                  <p title={i === 2 && q.profit > 0 ? c.kpiHint.irpfTitle(Math.round(MODEL130_IRPF_RATE * 100)) : undefined} className={(i === 2 ? "leading-snug" : "truncate") + " mt-1 text-[11px] font-medium text-muted sm:text-xs"}>{k.hint}</p>
                </div>
              ))}
            </div>

            <div className={`mt-3 grid gap-3 sm:mt-4 ${tab === "overview" ? "lg:grid-cols-[1.15fr_1fr]" : ""}`}>
              {tab !== "models" ? <Invoices q={q} c={c} lang={lang} /> : null}
              {tab !== "invoices" ? <Models q={q} quarter={quarter} c={c} lang={lang} /> : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
