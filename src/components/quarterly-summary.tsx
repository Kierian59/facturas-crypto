"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useStore, useT } from "@/lib/store";
import { formatEur, round2 } from "@/lib/format";
import { cobradoEur, inQuarterByCobro, quarterByIndex } from "@/lib/tax";
import { sumExpenses } from "@/lib/expenses";

type Row = { k: 1 | 2 | 3 | 4; ingresos: number; gastos: number; neto: number };

/** Resumen trimestral : ingresos cobrados (par date de cobro, comme « Declarado por cobro ») vs gastos deducibles. */
export function QuarterlySummary({ year, compact = false }: { year: number; compact?: boolean }) {
  const { invoices, expenses, settings } = useStore();
  const t = useT();
  const tq = t.quarterly;
  const locale = settings.locale;

  const { rows, total } = useMemo(() => {
    const rows: Row[] = ([1, 2, 3, 4] as const).map((k) => {
      const qq = quarterByIndex(year, k, locale);
      const ingresos = round2(invoices.filter((i) => inQuarterByCobro(i, qq)).reduce((s, i) => s + cobradoEur(i), 0));
      const gastos = sumExpenses(expenses.filter((e) => !!e.date && e.date >= qq.start && e.date <= qq.end)).deductible;
      return { k, ingresos, gastos, neto: round2(ingresos - gastos) };
    });
    const total = {
      ingresos: round2(rows.reduce((s, r) => s + r.ingresos, 0)),
      gastos: round2(rows.reduce((s, r) => s + r.gastos, 0)),
      neto: round2(rows.reduce((s, r) => s + r.neto, 0)),
    };
    return { rows, total };
  }, [invoices, expenses, year, locale]);

  const netoCls = (n: number) => (n < 0 ? "text-danger" : "text-olive");

  return (
    <section className="mt-6 paper-card rounded-2xl p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-terracotta">{tq.kicker} · {year}</p>
          <h2 className={"font-display mt-0.5 " + (compact ? "text-lg" : "text-xl")}>{tq.title}</h2>
        </div>
        {compact ? (
          <Link href="/gastos" className="text-xs uppercase tracking-wide text-terracotta hover:underline">{tq.seeExpenses}</Link>
        ) : null}
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[26rem] text-sm tabular">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-muted">
              <th className="py-2 pr-2 font-medium">{tq.period}</th>
              <th className="py-2 px-2 text-right font-medium">{tq.income}</th>
              <th className="py-2 px-2 text-right font-medium">{tq.expenses}</th>
              <th className="py-2 pl-2 text-right font-medium">{tq.net}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.k} className="border-b border-line/60">
                <td className="py-2 pr-2 font-medium">T{r.k}</td>
                <td className="py-2 px-2 text-right">{formatEur(r.ingresos, locale)}</td>
                <td className="py-2 px-2 text-right">{formatEur(r.gastos, locale)}</td>
                <td className={"py-2 pl-2 text-right font-medium " + netoCls(r.neto)}>{formatEur(r.neto, locale)}</td>
              </tr>
            ))}
            <tr className="bg-paper-2/60 font-medium">
              <td className="py-2 pr-2">{tq.total}</td>
              <td className="py-2 px-2 text-right">{formatEur(total.ingresos, locale)}</td>
              <td className="py-2 px-2 text-right">{formatEur(total.gastos, locale)}</td>
              <td className={"py-2 pl-2 text-right " + netoCls(total.neto)}>{formatEur(total.neto, locale)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted">{tq.hint}</p>
    </section>
  );
}
