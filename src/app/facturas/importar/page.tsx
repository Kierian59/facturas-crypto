"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { useStore, useT } from "@/lib/store";
import { formatEur, invoiceBase, irpfAmount, isoDate, round2, uid } from "@/lib/format";
import { COUNTRIES, countryByCode, countryName, resolveCountry } from "@/lib/countries";
import { uploadProofFile } from "@/lib/proof";
import type { Client, Invoice, LineItem, ProofFileRef } from "@/lib/types";
import type { InvoiceImportFields } from "@/lib/invoice-import-extract";

const MAX_UPLOAD = 4_000_000;
const ACCEPT = "application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png";

type ItemStatus = "queued" | "reading" | "review" | "saved" | "skipped" | "rejected";

type Item = {
  key: string;
  file: File;
  name: string;
  status: ItemStatus;
  fields: InvoiceImportFields | null;
  warnings: string[];
  readError: string;
  rejectReason?: "tooBig" | "badType";
  previewUrl: string;
  savedId?: string;
};

type LineDraft = { id: string; description: string; quantity: string; unitPrice: string };

type Review = {
  number: string;
  issueDate: string;
  serviceDate: string;
  dueDate: string;
  clientId: string; // "" = nouveau client
  clientName: string;
  clientTaxId: string;
  clientCountry: string; // code ISO ou ""
  clientAddress: string;
  matched: boolean;
  lines: LineDraft[];
  ivaRate: string;
  irpfRate: string;
  paid: boolean;
  cobroDate: string;
  cobroEur: string;
};

const numStr = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) ? String(n) : "");
const parseNum = (v: string) => {
  const n = Number(v.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
const normId = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
const normName = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

function isAccepted(file: File): boolean {
  const n = file.name.toLowerCase();
  return (
    file.type === "application/pdf" || file.type === "image/jpeg" || file.type === "image/png" ||
    /\.(pdf|jpe?g|png)$/.test(n)
  );
}

function emptyFields(): InvoiceImportFields {
  return {
    numeroFactura: null, fechaEmision: null, fechaPrestacion: null, fechaVencimiento: null, fechaCobro: null,
    clienteNombre: null, clienteNif: null, clientePais: null, clienteDireccion: null, lineas: [], descripcion: null,
    baseImponible: null, tipoIva: null, cuotaIva: null, tipoIrpf: null, cuotaIrpf: null, total: null, moneda: null,
  };
}

export default function ImportarFacturasPage() {
  const { clients, invoices, settings, canWrite, upsertClient, upsertInvoice } = useStore();
  const t = useT();
  const ti = t.facturas.imp;
  const locale = settings.locale;
  const [items, setItems] = useState<Item[]>([]);
  const [currentKey, setCurrentKey] = useState<string | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());
  // Fichiers par clé : la lecture démarre avant le rendu suivant, quand l'état React n'est pas encore à jour.
  const filesRef = useRef<Record<string, File>>({});

  const patchItem = (key: string, p: Partial<Item>) =>
    setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)));

  function findClient(f: InvoiceImportFields): Client | undefined {
    const tax = f.clienteNif ? normId(f.clienteNif) : "";
    if (tax) {
      const byTax = clients.find((c) => c.taxId && normId(c.taxId) === tax);
      if (byTax) return byTax;
    }
    const name = f.clienteNombre ? normName(f.clienteNombre) : "";
    return name ? clients.find((c) => normName(c.brand) === name) : undefined;
  }

  function buildReview(f: InvoiceImportFields): Review {
    const match = findClient(f);
    let lines: LineDraft[] = f.lineas
      .filter((l) => l.descripcion || l.precioUnitario)
      .map((l) => ({ id: uid("li"), description: l.descripcion, quantity: numStr(l.cantidad) || "1", unitPrice: numStr(l.precioUnitario) }));
    const linesSum = round2(lines.reduce((s, l) => s + parseNum(l.quantity) * parseNum(l.unitPrice), 0));
    if (!lines.length || (f.baseImponible != null && Math.abs(linesSum - f.baseImponible) > 0.05)) {
      // Les lignes ne donnent pas la base lue : on propose une seule ligne avec la base (l'utilisateur peut détailler).
      if (f.baseImponible != null || !lines.length) {
        const desc = lines.map((l) => l.description).filter(Boolean).join(" · ") || f.descripcion || "";
        lines = [{ id: uid("li"), description: desc, quantity: "1", unitPrice: numStr(f.baseImponible) }];
      }
    }
    const base = f.baseImponible ?? 0;
    const iva = f.tipoIva ?? (f.cuotaIva && base ? round2((f.cuotaIva / base) * 100) : 0);
    const irpf = f.tipoIrpf ?? 0;
    const total = round2(base + round2(base * (iva / 100)) - irpfAmount(base, irpf));
    const country = match ? match.countryCode : f.clientePais && countryByCode(f.clientePais) ? f.clientePais : "";
    return {
      number: f.numeroFactura ?? "",
      issueDate: f.fechaEmision ?? "",
      serviceDate: f.fechaPrestacion ?? "",
      dueDate: f.fechaVencimiento ?? "",
      clientId: match?.id ?? "",
      clientName: match?.brand ?? f.clienteNombre ?? "",
      clientTaxId: match?.taxId || f.clienteNif || "",
      clientCountry: country,
      clientAddress: match?.address || f.clienteDireccion || "",
      matched: !!match,
      lines,
      ivaRate: iva ? String(iva) : "0",
      irpfRate: irpf ? String(irpf) : "0",
      paid: !!f.fechaCobro,
      cobroDate: f.fechaCobro ?? "",
      cobroEur: f.fechaCobro ? String(f.total ?? total) : "",
    };
  }

  async function readOne(key: string) {
    const it = filesRef.current[key];
    if (!it) return;
    patchItem(key, { status: "reading" });
    try {
      const fd = new FormData();
      fd.append("file", it);
      const res = await fetch("/api/facturas/extract", { method: "POST", body: fd });
      if (res.status === 402) {
        patchItem(key, { status: "review", fields: emptyFields(), readError: ti.paywall });
        return;
      }
      if (res.status === 413) {
        patchItem(key, { status: "rejected", rejectReason: "tooBig" });
        return;
      }
      if (res.status === 415) {
        patchItem(key, { status: "rejected", rejectReason: "badType" });
        return;
      }
      const j = res.ok ? await res.json().catch(() => null) : null;
      if (j?.ok && j.fields) {
        patchItem(key, { status: "review", fields: j.fields as InvoiceImportFields, warnings: Array.isArray(j.warnings) ? j.warnings : [], readError: "" });
      } else {
        const err = typeof j?.error === "string" ? j.error : "unavailable";
        patchItem(key, {
          status: "review",
          fields: emptyFields(),
          readError: err === "scan" ? ti.failScan : err === "image" ? ti.failImage : ti.failed,
        });
      }
    } catch {
      patchItem(key, { status: "review", fields: emptyFields(), readError: ti.failed });
    }
  }

  function addFiles(files: FileList | File[]) {
    const added: Item[] = Array.from(files).map((file) => {
      const ok = isAccepted(file);
      const tooBig = file.size > MAX_UPLOAD;
      return {
        key: uid("imp"),
        file,
        name: file.name,
        status: !ok || tooBig ? "rejected" : "queued",
        rejectReason: !ok ? "badType" : tooBig ? "tooBig" : undefined,
        fields: null,
        warnings: [],
        readError: "",
        previewUrl: URL.createObjectURL(file),
      };
    });
    for (const it of added) filesRef.current[it.key] = it.file;
    setItems((xs) => [...xs, ...added]);
    for (const it of added) {
      if (it.status !== "queued") continue;
      chain.current = chain.current.then(() => readOne(it.key));
    }
  }

  // Ouvre la première facture prête à relire quand aucune n'est en cours de relecture.
  useEffect(() => {
    if (currentKey) return;
    const next = items.find((x) => x.status === "review");
    if (next && next.fields) {
      setCurrentKey(next.key);
      setReview(buildReview(next.fields));
      setError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, currentKey]);

  const current = currentKey ? items.find((x) => x.key === currentKey) ?? null : null;

  const totals = useMemo(() => {
    if (!review) return null;
    const lines: LineItem[] = review.lines.map((l) => ({ id: l.id, description: l.description, quantity: parseNum(l.quantity), unitPriceEur: parseNum(l.unitPrice) }));
    const base = invoiceBase(lines);
    const ivaRate = parseNum(review.ivaRate);
    const iva = round2(base * (ivaRate / 100));
    const irpfRate = parseNum(review.irpfRate);
    const irpf = irpfAmount(base, irpfRate);
    return { base, iva, irpf, total: round2(base + iva - irpf), ivaRate, irpfRate };
  }, [review]);

  const duplicate = review?.number.trim()
    ? invoices.some((i) => (i.number ?? "").trim().toLowerCase() === review.number.trim().toLowerCase())
    : false;

  function patchReview(p: Partial<Review>) {
    setReview((r) => (r ? { ...r, ...p } : r));
  }

  function selectClient(id: string) {
    if (!review) return;
    const c = clients.find((x) => x.id === id);
    if (!c) {
      const f = current?.fields;
      patchReview({ clientId: "", clientName: f?.clienteNombre ?? "", clientTaxId: f?.clienteNif ?? "", clientCountry: f?.clientePais ?? "", clientAddress: f?.clienteDireccion ?? "", matched: false });
      return;
    }
    patchReview({ clientId: c.id, clientName: c.brand, clientTaxId: c.taxId, clientCountry: c.countryCode, clientAddress: c.address, matched: true });
  }

  function next() {
    setCurrentKey(null);
    setReview(null);
    setError("");
  }

  async function save() {
    if (!review || !current || !totals) return;
    const number = review.number.trim();
    if (!number) return setError(ti.needNumber);
    if (!review.issueDate) return setError(ti.needDate);
    if (!review.clientId && !review.clientName.trim()) return setError(ti.needClient);
    const lines: LineItem[] = review.lines
      .filter((l) => l.description.trim() || parseNum(l.unitPrice))
      .map((l) => ({ id: l.id, description: l.description.trim(), quantity: parseNum(l.quantity), unitPriceEur: parseNum(l.unitPrice) }));
    if (!lines.length) return setError(ti.needLines);
    if (!(totals.base > 0)) return setError(ti.needBase);
    const cobroEur = parseNum(review.cobroEur);
    if (review.paid && (!review.cobroDate || !(cobroEur > 0))) return setError(ti.needCobro);

    setSaving(true);
    setError("");
    const today = isoDate();

    let clientId = review.clientId;
    if (!clientId) {
      const code = review.clientCountry;
      const known = code ? countryByCode(code) : resolveCountry(code);
      const client: Client = {
        id: uid("cli"),
        brand: review.clientName.trim(),
        country: known ? countryName(known, locale) : "",
        countryCode: known?.code ?? "",
        address: review.clientAddress.trim(),
        taxId: review.clientTaxId.trim(),
        email: "",
        notes: "",
        horsUE: known ? known.horsUE : true,
        createdAt: today,
      };
      upsertClient(client);
      clientId = client.id;
    }

    const id = uid("imp");
    let importFile: ProofFileRef | null = null;
    const up = await uploadProofFile(id, current.file);
    if (up.ok) importFile = up.ref;

    const inv: Invoice = {
      id,
      number,
      status: review.paid ? "cobrada" : "emise",
      clientId,
      issueDate: review.issueDate,
      serviceDate: review.serviceDate || review.issueDate,
      dueDate: review.dueDate,
      cobroDate: review.paid ? review.cobroDate : "",
      items: lines,
      notes: "",
      irpfRate: totals.irpfRate,
      vatRate: totals.ivaRate > 0 ? totals.ivaRate : null,
      payment: review.paid
        ? {
            asset: "EUR", amount: cobroEur, eurEquivalent: cobroEur, rate: 1, rateDate: review.cobroDate,
            rateSource: "", txHash: "", network: "", walletId: "", walletAddress: "",
          }
        : null,
      huella: "",
      source: "import",
      importFile,
      createdAt: today,
      updatedAt: today,
    };
    upsertInvoice(inv);
    patchItem(current.key, { status: "saved", savedId: id });
    setSaving(false);
    next();
  }

  function skip() {
    if (current) patchItem(current.key, { status: "skipped" });
    next();
  }

  const savedCount = items.filter((x) => x.status === "saved").length;
  const pendingCount = items.filter((x) => x.status === "queued" || x.status === "reading" || x.status === "review").length;
  const finished = items.length > 0 && pendingCount === 0 && !currentKey;

  const statusLabel = (it: Item) => {
    if (it.status === "queued") return ti.waiting;
    if (it.status === "reading") return ti.reading;
    if (it.status === "review") return it.key === currentKey ? "…" : ti.toReview;
    if (it.status === "saved") return ti.saved;
    if (it.status === "skipped") return ti.skipped;
    return it.rejectReason === "tooBig" ? ti.tooBig : ti.badType;
  };

  return (
    <div className="max-w-3xl">
      <p className="text-[11px] uppercase tracking-[0.18em] text-terracotta">{ti.kicker}</p>
      <h1 className="font-display text-3xl mt-1">{ti.title}</h1>
      <p className="mt-2 text-sm text-muted leading-relaxed">{ti.intro}</p>

      {!canWrite ? (
        <div className="mt-4 rounded-xl border border-line bg-paper-2 px-3 py-2 text-sm">
          {ti.paywall}{" "}
          <Link href="/billing" className="text-terracotta underline">{ti.seePlans}</Link>
        </div>
      ) : null}

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (canWrite && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
        }}
        className={`mt-5 rounded-2xl border-2 border-dashed px-4 py-8 text-center ${dragOver ? "border-olive bg-olive-mist" : "border-line bg-paper-2"}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <Button type="button" onClick={() => inputRef.current?.click()} disabled={!canWrite}>
          {ti.pick}
        </Button>
        <p className="mt-2 text-sm text-ink-soft">{ti.drop}</p>
        <p className="mt-1 text-xs text-muted">{ti.formats}</p>
      </div>

      {items.length ? (
        <ul className="mt-4 space-y-1.5">
          {items.map((it) => (
            <li key={it.key} className={`paper-card rounded-xl px-3 py-2 flex items-center justify-between gap-3 text-sm ${it.key === currentKey ? "ring-1 ring-olive" : ""}`}>
              <span className="min-w-0 truncate">{it.name}</span>
              <span className="shrink-0 flex items-center gap-2 text-xs text-muted">
                {it.status === "saved" && it.savedId ? (
                  <Link href={`/facturas/${it.savedId}`} className="text-olive underline">{ti.saved}</Link>
                ) : (
                  statusLabel(it)
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {current && review && totals ? (
        <section className="mt-6 space-y-4">
          <div>
            <h2 className="font-display text-2xl">
              {ti.reviewTitle(items.findIndex((x) => x.key === current.key) + 1, items.filter((x) => x.status !== "rejected").length)}
            </h2>
            <p className="mt-1 text-sm text-muted">{ti.reviewHint}</p>
            <a href={current.previewUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm text-olive underline">
              {ti.original} · {current.name}
            </a>
          </div>

          {current.readError ? <p className="rounded-xl border border-line bg-paper-2 px-3 py-2 text-sm text-warn">{current.readError}</p> : null}
          {current.fields?.moneda && current.fields.moneda !== "EUR" ? (
            <p className="rounded-xl border border-line bg-paper-2 px-3 py-2 text-sm text-warn">{ti.currencyWarn(current.fields.moneda)}</p>
          ) : null}
          {current.warnings.includes("amounts") ? <p className="text-sm text-warn">{ti.amountsWarn}</p> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={ti.number} required hint={ti.numberHint}>
              <Input value={review.number} onChange={(e) => patchReview({ number: e.target.value })} />
              {duplicate ? <p className="mt-1 text-xs text-warn">{ti.duplicate(review.number.trim())}</p> : null}
            </Field>
            <Field label={t.facturas.issueDate} required>
              <Input type="date" value={review.issueDate} onChange={(e) => patchReview({ issueDate: e.target.value })} />
            </Field>
            <Field label={t.facturas.serviceDate} optional>
              <Input type="date" value={review.serviceDate} onChange={(e) => patchReview({ serviceDate: e.target.value })} />
            </Field>
            <Field label={t.facturas.dueDate} optional>
              <Input type="date" value={review.dueDate} onChange={(e) => patchReview({ dueDate: e.target.value })} />
            </Field>
          </div>

          <div className="paper-card rounded-2xl p-4 space-y-3">
            <p className="text-[11px] uppercase tracking-wide text-terracotta">{ti.clientSection}</p>
            <Field label={ti.existingClient}>
              <Select value={review.clientId} onChange={(e) => selectClient(e.target.value)}>
                <option value="">{ti.newClient}</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.brand}</option>
                ))}
              </Select>
              {review.matched ? <p className="mt-1 text-xs text-olive">{ti.matched}</p> : null}
            </Field>
            {!review.clientId ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={ti.clientName} required>
                  <Input value={review.clientName} onChange={(e) => patchReview({ clientName: e.target.value })} />
                </Field>
                <Field label={ti.clientTaxId} optional>
                  <Input value={review.clientTaxId} onChange={(e) => patchReview({ clientTaxId: e.target.value })} />
                </Field>
                <Field label={ti.clientCountry} optional>
                  <Select value={review.clientCountry} onChange={(e) => patchReview({ clientCountry: e.target.value })}>
                    <option value="">—</option>
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>{countryName(c, locale)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label={ti.clientAddress} optional>
                  <Input value={review.clientAddress} onChange={(e) => patchReview({ clientAddress: e.target.value })} />
                </Field>
              </div>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-wide text-terracotta">{ti.lines}</p>
            {review.lines.map((l, i) => (
              <div key={l.id} className="paper-card rounded-2xl p-3 space-y-2">
                <Field label={`${t.facturas.line(i + 1)} · ${ti.description}`}>
                  <Textarea
                    rows={2}
                    value={l.description}
                    onChange={(e) => patchReview({ lines: review.lines.map((x) => (x.id === l.id ? { ...x, description: e.target.value } : x)) })}
                  />
                </Field>
                <div className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
                  <Field label={t.facturas.qty}>
                    <Input type="number" min={0} step="0.01" value={l.quantity}
                      onChange={(e) => patchReview({ lines: review.lines.map((x) => (x.id === l.id ? { ...x, quantity: e.target.value } : x)) })} />
                  </Field>
                  <Field label={t.facturas.unitPrice}>
                    <Input type="number" min={0} step="0.01" value={l.unitPrice}
                      onChange={(e) => patchReview({ lines: review.lines.map((x) => (x.id === l.id ? { ...x, unitPrice: e.target.value } : x)) })} />
                  </Field>
                  {review.lines.length > 1 ? (
                    <button type="button" className="pb-2.5 text-sm text-danger" aria-label="×"
                      onClick={() => patchReview({ lines: review.lines.filter((x) => x.id !== l.id) })}>×</button>
                  ) : <span />}
                </div>
              </div>
            ))}
            <button type="button" className="text-sm text-olive underline"
              onClick={() => patchReview({ lines: [...review.lines, { id: uid("li"), description: "", quantity: "1", unitPrice: "0" }] })}>
              {t.facturas.addLine}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={ti.ivaRate} optional>
              <Input type="number" min={0} max={100} step="0.01" value={review.ivaRate} onChange={(e) => patchReview({ ivaRate: e.target.value })} />
            </Field>
            <Field label={ti.irpfRate} optional>
              <Input type="number" min={0} max={100} step="0.01" value={review.irpfRate} onChange={(e) => patchReview({ irpfRate: e.target.value })} />
            </Field>
          </div>

          <div className="paper-card rounded-2xl p-4 text-sm space-y-1">
            <p><span className="text-muted">{ti.base}</span> <span className="tabular">{formatEur(totals.base, locale)}</span></p>
            <p><span className="text-muted">{ti.ivaAmount}</span> <span className="tabular">{formatEur(totals.iva, locale)}</span></p>
            {totals.irpf ? <p><span className="text-muted">{ti.irpfAmount}</span> <span className="tabular">−{formatEur(totals.irpf, locale)}</span></p> : null}
            <p className="font-medium"><span className="text-muted">{ti.total}</span> <span className="tabular">{formatEur(totals.total, locale)}</span></p>
            {current.fields?.total != null && (!current.fields.moneda || current.fields.moneda === "EUR") && Math.abs(current.fields.total - totals.total) > 0.05 ? (
              <p className="text-xs text-warn">{ti.amountsWarn} ({ti.total}: {formatEur(current.fields.total, locale)})</p>
            ) : null}
          </div>

          <div className="paper-card rounded-2xl p-4 space-y-3">
            <Field label={ti.status}>
              <Select value={review.paid ? "cobrada" : "emise"} onChange={(e) => {
                const paid = e.target.value === "cobrada";
                patchReview({ paid, cobroEur: paid && !review.cobroEur ? String(totals.total) : review.cobroEur });
              }}>
                <option value="emise">{ti.statusIssued}</option>
                <option value="cobrada">{ti.statusPaid}</option>
              </Select>
            </Field>
            {review.paid ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={ti.cobroDate} required hint={ti.cobroHint}>
                  <Input type="date" value={review.cobroDate} onChange={(e) => patchReview({ cobroDate: e.target.value })} />
                </Field>
                <Field label={ti.cobroEur} required>
                  <Input type="number" min={0} step="0.01" value={review.cobroEur} onChange={(e) => patchReview({ cobroEur: e.target.value })} />
                </Field>
              </div>
            ) : null}
          </div>

          {error ? <p className="text-sm text-danger">{error}</p> : null}

          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void save()} disabled={saving || !canWrite}>{ti.save}</Button>
            <Button variant="ghost" onClick={skip} disabled={saving}>{ti.skip}</Button>
          </div>
        </section>
      ) : null}

      {finished ? (
        <div className="mt-6 paper-card rounded-2xl p-4">
          <p className="font-display text-xl">{ti.doneTitle}</p>
          <p className="mt-1 text-sm text-muted">{ti.doneBody(savedCount)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/facturas"><Button>{ti.seeInvoices}</Button></Link>
            <Button variant="ghost" onClick={() => { setItems([]); }}>{ti.importMore}</Button>
          </div>
        </div>
      ) : null}

      {!finished ? (
        <p className="mt-6">
          <Link href="/facturas" className="text-sm text-olive underline">{ti.cancel}</Link>
        </p>
      ) : null}
    </div>
  );
}
