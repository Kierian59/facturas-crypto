import type { CryptoOperation, CryptoOpType } from "./types";
import { round2 } from "./format";

export function emptyCryptoOp(id: string, today: string): CryptoOperation {
  return {
    id,
    date: today,
    type: "compra",
    token: "",
    quantity: 0,
    eurValue: 0,
    feesEur: 0,
    platform: "",
    txHash: "",
    notes: "",
    createdAt: today,
    updatedAt: today,
  };
}

export function opDay(o: CryptoOperation): string {
  return o.date.slice(0, 10);
}

export function opTime(o: CryptoOperation): string {
  return o.date.length > 10 ? o.date.slice(11, 16) : "";
}

export function opYear(o: CryptoOperation): number {
  return Number(o.date.slice(0, 4));
}

export type CryptoSummary = {
  airdropEur: number;
  airdropCount: number;
  salesEur: number;
  salesCount: number;
  comprasEur: number;
  comprasCount: number;
  feesEur: number;
};

/** Totaux annuels pour la Renta. Aucun calcul fiscal (le FIFO est fait par le fiscalista). */
export function summarizeCryptoOps(list: CryptoOperation[]): CryptoSummary {
  const s: CryptoSummary = {
    airdropEur: 0, airdropCount: 0, salesEur: 0, salesCount: 0, comprasEur: 0, comprasCount: 0, feesEur: 0,
  };
  for (const o of list) {
    if (o.type === "airdrop") { s.airdropEur += o.eurValue; s.airdropCount++; }
    else if (o.type === "venta" || o.type === "swap") { s.salesEur += o.eurValue; s.salesCount++; }
    else if (o.type === "compra") { s.comprasEur += o.eurValue; s.comprasCount++; }
    s.feesEur += o.feesEur || 0;
  }
  return {
    airdropEur: round2(s.airdropEur),
    airdropCount: s.airdropCount,
    salesEur: round2(s.salesEur),
    salesCount: s.salesCount,
    comprasEur: round2(s.comprasEur),
    comprasCount: s.comprasCount,
    feesEur: round2(s.feesEur),
  };
}

function csvCell(v: string | number): string {
  const s = typeof v === "number" ? v.toFixed(2).replace(".", ",") : v;
  return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/** Quantité crypto : jusqu'à 8 décimales, virgule décimale, sans zéros inutiles. */
function qtyCell(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return n.toFixed(8).replace(/\.?0+$/, "").replace(".", ",");
}

const RENTA_HINT: Record<CryptoOpType, string> = {
  airdrop: "Ganancia patrimonial - base general",
  compra: "Adquisición (coste para FIFO)",
  venta: "Transmisión - base del ahorro (FIFO)",
  swap: "Permuta - base del ahorro (FIFO)",
};

/** CSV « ; » (Excel ES/FR), décimales à virgule, BOM UTF-8 — comme l'export de Gastos. */
export function cryptoOpsCsv(list: CryptoOperation[], typeLabel: (t: CryptoOpType) => string): string {
  const head = [
    "Fecha", "Hora", "Tipo", "Token", "Cantidad", "Valor EUR", "Comisiones EUR",
    "Exchange / wallet", "TX hash", "Tratamiento Renta (orientativo)", "Notas",
  ];
  const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
  const rows = sorted.map((o) => [
    opDay(o), opTime(o), typeLabel(o.type), o.token, qtyCell(o.quantity), o.eurValue, o.feesEur,
    o.platform, o.txHash, RENTA_HINT[o.type] ?? "", o.notes,
  ]);
  return "\ufeff" + [head, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
}
