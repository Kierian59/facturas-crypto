"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore, useT } from "@/lib/store";
import { AssetInput, Button, Disclaimer, Empty, Field, Input, PageTitle, Select, Textarea } from "@/components/ui";
import { formatDate, formatEur, isoDate, uid } from "@/lib/format";
import { cryptoOpsCsv, emptyCryptoOp, opDay, opTime, opYear, summarizeCryptoOps } from "@/lib/crypto-ops";
import { CRYPTO_OP_TYPES, type CryptoOperation, type CryptoOpType } from "@/lib/types";

type FormState = {
  day: string;
  time: string;
  type: CryptoOpType;
  token: string;
  quantity: string;
  eurValue: string;
  feesEur: string;
  platform: string;
  txHash: string;
  notes: string;
};

function parseNum(v: string): number {
  const n = Number(v.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function numStr(n: number): string {
  return n ? String(n) : "";
}

function formFrom(o: CryptoOperation): FormState {
  return {
    day: opDay(o),
    time: opTime(o),
    type: o.type,
    token: o.token,
    quantity: numStr(o.quantity),
    eurValue: numStr(o.eurValue),
    feesEur: numStr(o.feesEur),
    platform: o.platform,
    txHash: o.txHash,
    notes: o.notes,
  };
}

const TYPE_CLS: Record<CryptoOpType, string> = {
  airdrop: "bg-olive-mist text-olive",
  compra: "bg-paper-2 text-ink-soft",
  venta: "bg-[#f4e6d4] text-terracotta",
  swap: "bg-[#e7f0d8] text-[#3d5a2c]",
};

export default function CriptoPage() {
  const { cryptoOps, settings, upsertCryptoOp, deleteCryptoOp } = useStore();
  const t = useT();
  const tc = t.cripto;
  const locale = settings.locale;
  const today = isoDate();
  const currentYear = Number(today.slice(0, 4));
  const [year, setYear] = useState<number | "all">(currentYear);
  const [editing, setEditing] = useState<CryptoOperation | null>(null);
  const [form, setForm] = useState<FormState>(() => formFrom(emptyCryptoOp("", today)));
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const h = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(h);
  }, [toast]);

  const years = useMemo(() => {
    const s = new Set<number>([currentYear]);
    cryptoOps.forEach((o) => { const y = opYear(o); if (Number.isFinite(y) && y > 1900) s.add(y); });
    return [...s].sort((a, b) => b - a);
  }, [cryptoOps, currentYear]);

  const list = useMemo(
    () =>
      cryptoOps
        .filter((o) => year === "all" || opYear(o) === year)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [cryptoOps, year],
  );
  const sum = useMemo(() => summarizeCryptoOps(list), [list]);
  const periodLabel = year === "all" ? tc.all : String(year);

  function resetForm() {
    setEditing(null);
    setForm(formFrom(emptyCryptoOp("", today)));
    setErr("");
  }

  function startEdit(o: CryptoOperation) {
    setEditing(o);
    setForm(formFrom(o));
    setErr("");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function save() {
    const token = form.token.trim().toUpperCase();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.day)) return setErr(tc.errDate);
    if (!token) return setErr(tc.errToken);
    const quantity = parseNum(form.quantity);
    const eurValue = parseNum(form.eurValue);
    const feesEur = parseNum(form.feesEur);
    if (quantity < 0 || eurValue < 0 || feesEur < 0) return setErr(tc.errNegative);
    if (quantity === 0 && eurValue === 0) return setErr(tc.errAmount);
    const now = new Date().toISOString();
    const base = editing ?? { ...emptyCryptoOp(uid("cop"), today), createdAt: now };
    const op: CryptoOperation = {
      ...base,
      date: form.time ? form.day + "T" + form.time.slice(0, 5) : form.day,
      type: form.type,
      token,
      quantity,
      eurValue,
      feesEur,
      platform: form.platform.trim(),
      txHash: form.txHash.trim(),
      notes: form.notes.trim(),
      updatedAt: now,
    };
    upsertCryptoOp(op);
    const y = opYear(op);
    if (year !== "all" && y !== year) setYear(y);
    resetForm();
    setToast(editing ? tc.toastUpdated : tc.toastSaved);
  }

  function remove(o: CryptoOperation) {
    if (!confirm(tc.confirmDelete(tc.types[o.type] + " " + o.token + " · " + formatDate(opDay(o))))) return;
    deleteCryptoOp(o.id);
    if (editing?.id === o.id) resetForm();
  }

  function exportCsv() {
    const csv = cryptoOpsCsv(list, (ty) => tc.types[ty]);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cripto-renta-" + (year === "all" ? "todos" : year) + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <div>
      <PageTitle kicker={tc.kicker} title={tc.title} />

      <div className="mb-5 rounded-2xl border border-olive/30 bg-olive-mist/60 px-4 py-3 text-sm leading-relaxed text-ink-soft">
        <p className="font-medium text-ink">{tc.bannerTitle}</p>
        <p className="mt-1">{tc.bannerBody}</p>
      </div>

      {toast ? (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-olive px-4 py-2 text-sm text-white shadow-lg">
          {toast}
        </div>
      ) : null}

      <section className="paper-card mb-6 rounded-2xl p-4 md:p-5">
        <h2 className="font-display text-xl">{editing ? tc.editTitle : tc.addTitle}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={tc.date} required>
            <Input type="date" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} />
          </Field>
          <Field label={tc.time} optional>
            <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </Field>
          <Field label={tc.type} required>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CryptoOpType })}>
              {CRYPTO_OP_TYPES.map((ty) => <option key={ty} value={ty}>{tc.types[ty]}</option>)}
            </Select>
          </Field>
          <Field label={tc.token} required>
            <AssetInput value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} placeholder="SOL, USDC, PEPE…" />
          </Field>
          <Field label={tc.quantity}>
            <Input inputMode="decimal" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="0" />
          </Field>
          <Field label={tc.eurValue} hint={tc.eurValueHint}>
            <Input inputMode="decimal" value={form.eurValue} onChange={(e) => setForm({ ...form, eurValue: e.target.value })} placeholder="0,00" />
          </Field>
          <Field label={tc.fees} optional>
            <Input inputMode="decimal" value={form.feesEur} onChange={(e) => setForm({ ...form, feesEur: e.target.value })} placeholder="0,00" />
          </Field>
          <Field label={tc.platform} optional>
            <Input value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} placeholder={tc.platformPlaceholder} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={tc.txHash} optional>
              <Input value={form.txHash} onChange={(e) => setForm({ ...form, txHash: e.target.value })} spellCheck={false} autoComplete="off" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label={tc.notes} optional>
              <Textarea className="!min-h-[2.75rem]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder={tc.notesPlaceholder} />
            </Field>
          </div>
        </div>
        {err ? <p className="mt-3 text-sm text-danger">{err}</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={save}>{editing ? tc.update : tc.save}</Button>
          {editing ? <Button variant="ghost" onClick={resetForm}>{tc.cancel}</Button> : null}
          {editing ? (
            <Button variant="danger" className="ml-auto" onClick={() => remove(editing)}>{tc.delete}</Button>
          ) : null}
        </div>
      </section>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="block text-xs text-muted">{tc.year}</span>
          <Select
            value={year === "all" ? "all" : String(year)}
            onChange={(e) => setYear(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="!w-32"
          >
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
            <option value="all">{tc.all}</option>
          </Select>
        </label>
        <Button variant="ghost" className="ml-auto" onClick={exportCsv} disabled={list.length === 0}>
          {tc.exportCsv}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={tc.sumAirdrops} value={formatEur(sum.airdropEur, locale)} hint={periodLabel + " · " + tc.count(sum.airdropCount)} />
        <Stat label={tc.sumSales} value={formatEur(sum.salesEur, locale)} hint={periodLabel + " · " + tc.count(sum.salesCount)} note={tc.sumSalesNote} />
        <Stat
          label={tc.sumBuys}
          value={formatEur(sum.comprasEur, locale)}
          hint={tc.feesTotal + " : " + formatEur(sum.feesEur, locale) + " · " + tc.count(sum.comprasCount)}
        />
      </div>

      <div className="mt-5">
        {list.length === 0 ? (
          <Empty title={tc.empty} body={tc.emptyBody} />
        ) : (
          <ul className="paper-card divide-y divide-line rounded-2xl">
            {list.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => startEdit(o)}>
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <span className={"rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide " + TYPE_CLS[o.type]}>
                      {tc.types[o.type]}
                    </span>
                    <span>{o.token || "—"}</span>
                    <span className="text-muted tabular">· {formatQty(o.quantity, locale)}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatDate(opDay(o))}{opTime(o) ? " " + opTime(o) : ""}
                    {o.platform ? " · " + o.platform : ""}
                    {o.feesEur ? " · " + tc.feesShort + " " + formatEur(o.feesEur, locale) : ""}
                    {o.txHash ? " · TX " + (o.txHash.length > 14 ? o.txHash.slice(0, 8) + "…" + o.txHash.slice(-4) : o.txHash) : ""}
                    {o.notes ? " · " + o.notes : ""}
                  </p>
                </button>
                <span className="text-right tabular">{formatEur(o.eurValue, locale)}</span>
                <button type="button" className="text-xs text-danger" onClick={() => remove(o)}>
                  {tc.delete}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Disclaimer className="mt-8" />
    </div>
  );
}

function formatQty(n: number, locale: string): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "es-ES", { maximumFractionDigits: 8 }).format(n);
}

function Stat({ label, value, hint, note }: { label: string; value: string; hint: string; note?: string }) {
  return (
    <div className="paper-card rounded-2xl p-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl tabular leading-tight">{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
      {note ? <p className="mt-1 text-xs leading-relaxed text-muted">{note}</p> : null}
    </div>
  );
}
