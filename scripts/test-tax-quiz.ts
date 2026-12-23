import { computePlan, buildSnapshot, suggestAnswers, EMPTY_ANSWERS, type QuizAnswers } from "../src/lib/tax-quiz";
import type { Client, Invoice, Expense, CryptoOperation } from "../src/lib/types";

const profiles: { name: string; a: QuizAnswers; expectQ: string[]; expectA: string[]; expectRevisar?: string[] }[] = [
  {
    name: "Kierian: clientes fuera UE + SaaS extranjeros (UE y fuera UE) + trading cripto",
    a: { ...EMPTY_ANSWERS, clients: ["NOUE"], retention70: "no", foreignExpenses: "both", rent: "no", staff: "no", crypto: "yes", over50k: "no" },
    expectQ: ["303", "130", "349"], expectA: ["390", "100"],
  },
  {
    name: "Autónomo español con clientes en España y >70 % con retención",
    a: { ...EMPTY_ANSWERS, clients: ["ES"], retention70: "yes", foreignExpenses: "none", rent: "no", staff: "no", crypto: "no", over50k: "no" },
    expectQ: ["303", "130"], expectA: ["390", "100"], expectRevisar: ["130"],
  },
  {
    name: "B2B UE + más de 50.000 € en exchange extranjero",
    a: { ...EMPTY_ANSWERS, clients: ["UE"], retention70: "no", foreignExpenses: "none", rent: "no", staff: "no", crypto: "no", over50k: "yes" },
    expectQ: ["303", "130", "349"], expectA: ["390", "100", "721"],
  },
  {
    name: "Extra: alquiler con retención + empleados + 721 no seguro",
    a: { ...EMPTY_ANSWERS, clients: ["ES", "NOUE"], retention70: "no", foreignExpenses: "noue", rent: "yes", staff: "yes", crypto: "yes", over50k: "unsure" },
    expectQ: ["303", "130", "111", "115"], expectA: ["390", "100", "721", "180", "190"], expectRevisar: ["721"],
  },
];

let fails = 0;
for (const p of profiles) {
  const plan = computePlan(p.a);
  const q = plan.trimestrales.map((m) => m.id);
  const an = plan.anuales.map((m) => m.id);
  const rev = [...plan.trimestrales, ...plan.anuales].filter((m) => m.status === "revisar").map((m) => m.id);
  const ok = JSON.stringify(q) === JSON.stringify(p.expectQ) && JSON.stringify(an) === JSON.stringify(p.expectA) && JSON.stringify(rev) === JSON.stringify(p.expectRevisar ?? []);
  if (!ok) fails++;
  console.log(`${ok ? "OK " : "FAIL"} ${p.name}\n     trimestrales: ${plan.trimestrales.map((m) => m.id + "[" + m.status + "]").join(", ")}\n     anuales: ${plan.anuales.map((m) => m.id + "[" + m.status + "]").join(", ")}\n     casillas 303: ${plan.trimestrales[0].casillas.join(", ")}\n     notas: ${plan.notes.join(", ")}`);
}

// Snapshot con datos tipo Kierian
const client = (id: string, code: string, horsUE: boolean): Client => ({ id, brand: id, country: code, countryCode: code, address: "", taxId: "", email: "", notes: "", horsUE, createdAt: "2026-01-01" });
const inv = (id: string, clientId: string, cobroDate: string, eur: number): Invoice => ({ id, number: id, status: "cobrada", clientId, issueDate: cobroDate, serviceDate: cobroDate, dueDate: cobroDate, cobroDate, items: [{ id: "l", description: "post", quantity: 1, unitPriceEur: eur }], notes: "", irpfRate: 0, payment: { asset: "USDC", amount: eur, eurEquivalent: eur, rate: 1, rateDate: cobroDate, rateSource: "", txHash: "", network: "", walletId: "", walletAddress: "" }, huella: "", createdAt: cobroDate, updatedAt: cobroDate });
const exp = (id: string, date: string, base: number, origin: "ES" | "UE" | "NOUE"): Expense => ({ id, date, supplier: "s", supplierNif: "", invoiceNo: "", concept: "", category: "software", base, ivaRate: origin === "ES" ? "21" : "0", ivaAmount: origin === "ES" ? base * 0.21 : 0, total: base, affectPct: 100, ivaDeductible: true, inversionSujetoPasivo: origin !== "ES", paisProveedor: origin, rcRate: 21, file: null, notes: "", createdAt: date, updatedAt: date });
const op = (id: string, date: string, type: CryptoOperation["type"], eur: number): CryptoOperation => ({ id, date, type, token: "SOL", quantity: 1, eurValue: eur, feesEur: 0, platform: "", txHash: "", notes: "", createdAt: date, updatedAt: date });

const snap = buildSnapshot({
  clients: [client("c1", "US", true), client("c2", "AE", true)],
  invoices: [inv("F1", "c1", "2026-08-10", 500), inv("F2", "c2", "2026-10-05", 300), inv("F3", "c1", "2026-11-20", 200)],
  expenses: [exp("e1", "2026-10-02", 20, "UE"), exp("e2", "2026-11-02", 30, "NOUE"), exp("e3", "2026-09-02", 100, "ES")],
  cryptoOps: [op("o1", "2026-03-01", "airdrop", 40), op("o2", "2026-05-01", "swap", 150)],
}, "2026-12-23", "es");
console.log("\nSnapshot:", JSON.stringify({ quarter: snap.quarter.label, quarterStart: snap.quarter.start, cobradoQuarter: snap.cobradoQuarter, cobradoYear: snap.cobradoYear, gastosQuarter: snap.gastosQuarter, gastosYear: snap.gastosYear, rcUeQ: snap.rcUeBaseQuarter, rcNoUeQ: snap.rcNoUeBaseQuarter, m130: snap.m130, crypto: snap.crypto, detected: snap.detected }));
console.log("Sugerencias:", JSON.stringify(suggestAnswers(snap)));
const snapJan = buildSnapshot({ clients: [], invoices: [], expenses: [], cryptoOps: [] }, "2027-01-10", "es");
console.log("Trimestre en enero 2027 (plazo 4T):", snapJan.quarter.label, "año", snapJan.year);
process.exit(fails ? 1 : 0);
