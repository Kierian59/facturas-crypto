"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { markQuizOnboardingDone } from "@/lib/quiz-onboarding";
import { formatEur, invoiceBase, irpfAmount, isoDate, round2 } from "@/lib/format";
import { inQuarterByCobro, inQuarterByIssue } from "@/lib/tax";
import { inQuarter, model130, reverseChargeSummary, sumExpenses } from "@/lib/expenses";
import { asistenteCopy } from "@/lib/asistente-i18n";
import {
  snapshotQuarter, EMPTY_ANSWERS, activeSteps, irpfExplanation, nextDeadline, buildSnapshot, computePlan, isStepIdAnswered, normalizeAnswers, suggestAnswers, usesCrypto,
  type ClientZone, type Currency, type ModeloId, type ModeloResult, type QuizAnswers, type QuizStepId,
} from "@/lib/tax-quiz";

const STORAGE_KEY = "facturas-crypto-asistente-quiz-v1";

// Colours for the results page, grouped by tax theme.
const MODELO_BADGE: Record<ModeloId, string> = {
  "303": "bg-[#CDEFE6] text-[#0B554C]", // IVA
  "390": "bg-[#CDEFE6] text-[#0B554C]",
  "130": "bg-[#EAE4FB] text-[#55349E]", // IRPF
  "100": "bg-[#EAE4FB] text-[#55349E]",
  "349": "bg-[#DCEBFC] text-[#1E4FA3]", // UE
  "721": "bg-[#FCE6D3] text-[#94400D]", // crypto
  "111": "bg-[#F9E2EB] text-[#962D55]", // retenciones
  "115": "bg-[#F9E2EB] text-[#962D55]",
  "180": "bg-[#F9E2EB] text-[#962D55]",
  "190": "bg-[#F9E2EB] text-[#962D55]",
};

type ChatMsg = { role: "user" | "assistant"; content: string };
type ChatState = "idle" | "sending" | "unavailable" | "error" | "paywall";

function loadSaved(): { answers: QuizAnswers; done: boolean } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { answers?: Partial<QuizAnswers>; done?: boolean };
    const answers = normalizeAnswers(p.answers);
    // Un quiz antiguo marcado como terminado sigue terminado solo si todas sus preguntas activas tienen respuesta.
    return { answers, done: !!p.done };

  } catch {
    return null;
  }
}

export function Asistente() {
  const { invoices, clients, expenses, cryptoOps, settings } = useStore();
  const { userId } = useAuth();
  const router = useRouter();
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    try { setWelcome(new URLSearchParams(window.location.search).get("welcome") === "1"); } catch { /* ignore */ }
  }, []);
  function skipWelcome() {
    markQuizOnboardingDone(userId);
    router.push("/panel");
  }
  const locale = settings.locale === "fr" ? "fr" : "es";
  const c = asistenteCopy(locale);

  const [answers, setAnswers] = useState<QuizAnswers>(EMPTY_ANSWERS);
  const [step, setStep] = useState(0);
  const [resultsTab, setResultsTab] = useState<"q" | "a">("q");
  const [done, setDone] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [quizChatOpen, setQuizChatOpen] = useState(false);

  useEffect(() => {
    const s = loadSaved();
    if (s) { setAnswers(s.answers); setDone(s.done); }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, done })); } catch { /* ignore */ }
  }, [answers, done, hydrated]);

  const snapshot = useMemo(
    () => buildSnapshot({ invoices, clients, expenses, cryptoOps }, isoDate(), locale),
    [invoices, clients, expenses, cryptoOps, locale],
  );
  const suggestions = useMemo(() => suggestAnswers(snapshot), [snapshot]);

  // Estimaciones con las mismas fórmulas que el panel (/panel).
  const est = useMemo(() => {
    const quarter = snapshotQuarter(isoDate(), locale);
    const year = snapshot.year;
    const issued = invoices.filter((i) => inQuarterByIssue(i, quarter));
    const qExp = expenses.filter((e) => inQuarter(e, quarter));
    const ivaOut = round2(issued.reduce((s, i) => s + (typeof i.vatRate === "number" && i.vatRate > 0 ? invoiceBase(i.items) * (i.vatRate / 100) : 0), 0));
    const rc = reverseChargeSummary(qExp);
    const ivaIn = sumExpenses(qExp).ivaDeductible;
    const res303 = round2(ivaOut + rc.ueDevengado + rc.noUeDevengado - ivaIn);
    const m = model130(invoices, expenses, year, quarter.q);
    const yearCobro = { ...quarter, start: `${year}-01-01` };
    const withheld = (qq: typeof yearCobro) => round2(invoices.filter((i) => inQuarterByCobro(i, qq) && i.irpfRate > 0).reduce((s, i) => s + irpfAmount(invoiceBase(i.items), i.irpfRate), 0));
    const retencionesYtd = withheld(yearCobro);
    const res130 = round2(Math.max(0, m.aIngresar - retencionesYtd));
    const paid130Ytd = round2(m.previousPayments + m.aIngresar);
    return { res303, res130, retencionesYtd, paid130Ytd, hasData: invoices.length > 0 || expenses.length > 0, label: quarter.label };
  }, [invoices, expenses, snapshot]);
  const plan = useMemo(() => (done ? computePlan(answers) : null), [answers, done]);
  useEffect(() => {
    if (hydrated && done) markQuizOnboardingDone(userId);
  }, [hydrated, done, userId]);


  function redo() {
    setAnswers(EMPTY_ANSWERS);
    setStep(0);
    setDone(false);
  }

  const eur = (n: number) => formatEur(n, locale);

  // ---------------- Chat ----------------
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [chatState, setChatState] = useState<ChatState>("idle");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [chat, chatState]);

  const chatContext = useMemo(() => {
    const p = done ? computePlan(answers) : null;
    return {
      quizTerminado: done,
      respuestas: done ? answers : null,
      irpfEnFacturasYModelo130: done ? irpfExplanation(answers, locale) : null,
      divisasDeCobro: answers.currencies.length ? answers.currencies : null,
      modelosTrimestrales: p ? p.trimestrales.map((m) => `${m.id} (${m.status})`) : null,
      modelosAnuales: p ? p.anuales.map((m) => `${m.id} (${m.status})`) : null,
      cifras: {
        anio: snapshot.year,
        trimestre: `T${snapshot.quarter.q} ${snapshot.year}`,
        cobradoTrimestreEur: snapshot.cobradoQuarter,
        cobradoAnioEur: snapshot.cobradoYear,
        gastosDeduciblesTrimestreEur: snapshot.gastosQuarter,
        gastosDeduciblesAnioEur: snapshot.gastosYear,
        inversionSujetoPasivoUETrimestreBaseEur: snapshot.rcUeBaseQuarter,
        inversionSujetoPasivoFueraUETrimestreBaseEur: snapshot.rcNoUeBaseQuarter,
        modelo130IngresosAcumuladosEur: snapshot.m130?.ingresosYtd ?? null,
        modelo130GastosAcumuladosEur: snapshot.m130?.gastosYtd ?? null,
        ...(usesCrypto(answers) ? {
          criptoAirdropsEur: snapshot.crypto.airdropEur,
          criptoVentasSwapsEur: snapshot.crypto.salesEur,
          criptoOperaciones: snapshot.crypto.opsCount,
        } : {}),
      },
    };
  }, [answers, done, snapshot]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || chatState === "sending") return;
    const next: ChatMsg[] = [...chat, { role: "user", content: q }];
    setChat(next);
    setInput("");
    setChatState("sending");
    try {
      const res = await fetch("/api/asistente/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, context: chatContext, locale }),
      });
      if (res.status === 402) { setChatState("paywall"); return; }
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; reply?: string; error?: string };
      if (res.ok && data.ok && data.reply) {
        setChat([...next, { role: "assistant", content: data.reply }]);
        setChatState("idle");
      } else if (data.error === "ai_unavailable" || res.status === 503) {
        setChatState("unavailable");
      } else {
        setChatState("error");
      }
    } catch {
      setChatState("error");
    }
  }

  // ---------------- Render helpers ----------------
  function OptionButton({ selected, label, hint, onClick, multi, recommended }: { selected: boolean; label: string; hint?: string; onClick: () => void; multi?: boolean; recommended?: boolean }) {
    return (
      <button
        type="button"
        role={multi ? "checkbox" : "radio"}
        aria-checked={selected}
        onClick={onClick}
        className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm transition ${
          selected ? "border-forest bg-[#F4FCEB] text-ink" : "border-line-strong bg-card text-ink-soft hover:border-forest/50"
        }`}
      >
        <span className={`grid h-[18px] w-[18px] shrink-0 place-items-center border-2 text-[11px] ${multi ? "rounded-md" : "rounded-full"} ${selected ? "border-forest bg-forest text-lime" : "border-line-strong"}`}>
          {selected ? "✓" : ""}
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-bold">{label}</span>
          {hint ? <span className="ml-1.5 text-xs text-muted">{hint}</span> : null}
        </span>
        {recommended ? (
          <span title={c.suggested} className="shrink-0 rounded-full bg-[#E9F9DC] px-2 py-0.5 text-[10px] font-medium text-terracotta">
            {c.suggestedBadge}
          </span>
        ) : null}
      </button>
    );
  }

  const steps = activeSteps(answers);
  const cryptoUser = usesCrypto(answers);

  function stepHasSuggestion(id: QuizStepId): boolean {
    if (id === "currencies") return !!suggestions.currencies?.length;
    if (id === "clients") return !!suggestions.clients?.length;
    if (id === "retention70") return !!suggestions.retention70;
    if (id === "foreignExpenses") return !!suggestions.foreignExpenses;
    if (id === "crypto") return !!suggestions.crypto;
    return false;
  }

  function toggleCurrency(cur: Currency) {
    setAnswers((a) => {
      const has = a.currencies.includes(cur);
      const currencies = has ? a.currencies.filter((x) => x !== cur) : [...a.currencies, cur];
      // Si se desmarca "Cripto", se olvidan las respuestas cripto.
      const dropCrypto = !currencies.includes("crypto");
      return { ...a, currencies, crypto: dropCrypto ? null : a.crypto, over50k: dropCrypto ? null : a.over50k };
    });
  }

  function renderStep() {
    const idx = Math.min(step, steps.length - 1);
    const id = steps[idx];
    const q = c.questions[id];
    let body: React.ReactNode = null;

    if (id === "currencies") {
      const sug = suggestions.currencies ?? [];
      body = (
        <div className="grid gap-2">
          {c.currencyOpts.map((o) => (
            <OptionButton key={o.value} multi recommended={sug.includes(o.value)} selected={answers.currencies.includes(o.value)} label={o.label} hint={o.hint} onClick={() => toggleCurrency(o.value)} />
          ))}
        </div>
      );
    } else if (id === "clients") {
      const toggle = (z: ClientZone) =>
        setAnswers((a) => ({ ...a, clients: a.clients.includes(z) ? a.clients.filter((x) => x !== z) : [...a.clients, z] }));
      const sug = suggestions.clients ?? [];
      body = (
        <div className="grid gap-2">
          {c.clientOpts.map((o) => (
            <OptionButton key={o.value} multi recommended={sug.includes(o.value)} selected={answers.clients.includes(o.value)} label={o.label} hint={o.hint} onClick={() => toggle(o.value)} />
          ))}
        </div>
      );
    } else if (id === "retention70") {
      body = (
        <div className="grid gap-2">
          {c.irpfOpts.map((o) => (
            <OptionButton key={o.value} selected={answers.irpfRate === o.value} label={o.label} hint={o.hint} onClick={() => setAnswers((a) => ({ ...a, irpfRate: o.value, retention70: o.value === "0" ? "no" : "yes" }))} />
          ))}
        </div>
      );
    } else if (id === "activity" || id === "esClientType" || id === "esBusinessShare" || id === "activityStart") {
      const opts =
        id === "activity" ? c.activityOpts.map((o) => ({ ...o, selected: answers.activityKind === o.value, set: () => setAnswers((a) => ({ ...a, activityKind: o.value })) }))
        : id === "esClientType" ? c.esClientTypeOpts.map((o) => ({ ...o, selected: answers.esClientType === o.value, set: () => setAnswers((a) => ({ ...a, esClientType: o.value })) }))
        : id === "esBusinessShare" ? c.esBusinessShareOpts.map((o) => ({ ...o, selected: answers.esBusinessShare === o.value, set: () => setAnswers((a) => ({ ...a, esBusinessShare: o.value })) }))
        : c.activityStartOpts.map((o) => ({ ...o, selected: answers.activityStart === o.value, set: () => setAnswers((a) => ({ ...a, activityStart: o.value })) }));
      body = (
        <div className="grid gap-2">
          {opts.map((o) => (
            <OptionButton key={o.value} selected={o.selected} label={o.label} hint={o.hint} onClick={o.set} />
          ))}
        </div>
      );
    } else if (id === "rent" || id === "staff" || id === "crypto") {
      const key = id;
      const sug = id === "crypto" ? suggestions.crypto : undefined;
      body = (
        <div className="grid gap-2">
          {c.yesNo.map((o) => (
            <OptionButton key={o.value} recommended={sug === o.value} selected={answers[key] === o.value} label={o.label} onClick={() => setAnswers((a) => ({ ...a, [key]: o.value }))} />
          ))}
        </div>
      );
    } else if (id === "foreignExpenses") {
      const sug = suggestions.foreignExpenses;
      body = (
        <div className="grid gap-2">
          {c.foreignOpts.map((o) => (
            <OptionButton key={o.value} recommended={sug === o.value} selected={answers.foreignExpenses === o.value} label={o.label} onClick={() => setAnswers((a) => ({ ...a, foreignExpenses: o.value }))} />
          ))}
        </div>
      );
    } else if (id === "over50k") {
      body = (
        <div className="grid gap-2">
          {c.over50kOpts.map((o) => (
            <OptionButton key={o.value} selected={answers.over50k === o.value} label={o.label} onClick={() => setAnswers((a) => ({ ...a, over50k: o.value }))} />
          ))}
        </div>
      );
    }

    const answered = isStepIdAnswered(answers, id);
    const last = idx === steps.length - 1;
    const hasSuggestion = stepHasSuggestion(id);
    const total = steps.length;

    return (
      <div className="flex min-h-[calc(100dvh-5rem)] flex-col items-center justify-center px-4 py-8">
        <div className="mx-auto w-full max-w-[460px]">
          <section className="rounded-[1.75rem] border border-line bg-card p-5 shadow-[0_2px_6px_rgba(22,51,0,0.05),0_30px_60px_-28px_rgba(22,51,0,0.25)] sm:p-6">
            <div className="flex items-center justify-between gap-3 text-xs text-muted">
              <span className="tabular font-bold text-ink-soft">{c.stepOf(idx + 1, total)}</span>
              {welcome ? (
                <button type="button" onClick={skipWelcome} className="text-xs text-muted underline underline-offset-2 hover:text-ink">
                  {c.welcomeSkipShort}
                </button>
              ) : (
                <span className="text-[11px] uppercase tracking-[0.14em] text-muted/80">{c.quizTitle}</span>
              )}
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E8EFEA]">
              <div className="h-full rounded-full bg-lime transition-all" style={{ width: ((idx + (answered ? 1 : 0)) / total) * 100 + "%" }} />
            </div>

            <h1 className="mt-5 text-xl font-extrabold leading-tight tracking-[-0.02em] text-ink sm:text-[1.4rem]">{q.title}</h1>
            {q.help ? <p className="mt-1.5 text-xs leading-relaxed text-muted">{q.help}</p> : null}
            {id === "clients" ? <p className="mt-1 text-xs text-muted">{c.multiHint}</p> : null}

            <div className="mt-4">{body}</div>
            {hasSuggestion ? <p className="mt-2 text-[11px] text-muted">{c.suggestedBadge} = {c.suggested}</p> : null}

            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStep(Math.max(0, idx - 1))}
                disabled={idx === 0}
                className="rounded-full px-3 py-2 text-sm font-semibold text-ink-soft hover:bg-paper-2 disabled:opacity-30"
              >
                ← {c.back}
              </button>
              <button
                type="button"
                disabled={!answered}
                onClick={() => (last ? setDone(true) : setStep(idx + 1))}
                className="rounded-full bg-lime px-5 py-2 text-sm font-bold text-forest transition-colors hover:bg-lime-hover disabled:opacity-40"
              >
                {last ? c.seeResults : c.next} →
              </button>
            </div>
          </section>

          <div className="mt-3 text-center">
            {!quizChatOpen ? (
              <button
                type="button"
                onClick={() => setQuizChatOpen(true)}
                className="text-xs text-muted underline underline-offset-2 hover:text-ink"
              >
                {c.chatDirect}
              </button>
            ) : null}
            <p className="mt-2 text-center text-[11px] leading-relaxed text-ink-soft/80">{c.disclaimerShort}</p>
          </div>

          {quizChatOpen ? <Chat /> : null}
        </div>
      </div>
    );
  }

  function ModeloCard({ m, amount }: { m: ModeloResult; amount?: React.ReactNode }) {
    const ok = m.status === "obligatorio";
    const reasons = m.reasons.filter((r) => c.reasons[r]);
    return (
      <details className={`group rounded-2xl border bg-card px-3.5 py-3 shadow-[0_1px_2px_rgba(22,51,0,0.04)] ${m.period === "trimestral" ? "border-[#D3EADF]" : "border-[#DDE0F5]"}`}>
        <summary className="flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[13px] font-extrabold ${MODELO_BADGE[m.id]}`}>{m.id}</span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[15px] font-bold leading-tight text-ink">{c.names[m.id]}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide ${ok ? "bg-[#E1F6D3] text-[#174B0D]" : "bg-[#FEF0C7] text-[#8A4B08]"}`}>
                {ok ? c.obligatorio : c.revisar}
              </span>
            </span>
            <span className="mt-0.5 block text-xs text-muted">{c.nextDeadline}: {nextDeadline(m.id, locale)}</span>
            {reasons[0] ? <span className="mt-1 block text-[13px] leading-snug text-ink-soft line-clamp-2 group-open:hidden">{reasons[0]}</span> : null}
            {amount ? <span className="mt-1.5 block text-right text-sm font-extrabold tabular text-forest">{amount}</span> : null}
            <span className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-2 ${m.period === "trimestral" ? "text-[#0B554C]" : "text-[#4338A8]"}`}>
              <span className="group-open:hidden">{c.seeDetails}</span>
              <span className="hidden group-open:inline">{c.hideDetails}</span>
              <span className="transition-transform group-open:rotate-180" aria-hidden>⌄</span>
            </span>
          </span>
        </summary>
        <div className="mt-3 border-t border-line pt-3">
          <p className="text-[11px] uppercase tracking-wide text-muted">{c.why}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-soft">
            {reasons.map((r) => <li key={r}>{c.reasons[r]}</li>)}
          </ul>
          <dl className="mt-3 space-y-1.5 text-sm text-ink-soft">
            <div><dt className="inline font-medium text-ink">{c.deadline}: </dt><dd className="inline">{c.deadlines[m.id]}</dd></div>
            {m.casillas.length ? (
              <div>
                <dt className="inline font-medium text-ink">{c.casillas}: </dt>
                <dd className="inline">{m.casillas.join(", ")}</dd>
                <p className="text-xs text-muted">{c.casillasNote}</p>
              </div>
            ) : null}
          </dl>
          <a href={m.link} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-terracotta underline underline-offset-2 hover:text-terracotta-deep">
            {c.official} ↗
          </a>
        </div>
      </details>
    );
  }


  function amountFor(m: ModeloResult): React.ReactNode {
    const muted = (t: string) => <span className="text-xs font-semibold text-muted">{t}</span>;
    if (!est.hasData) return muted(c.amtNoData);
    if (m.id === "303") {
      if (est.res303 < 0) return <span>{c.amtEstimate}: <span className="text-olive">{eur(est.res303)}</span> <span className="text-xs font-semibold text-muted">({c.amtRefund})</span></span>;
      return <span>{c.amtEstimate}: {eur(est.res303)}</span>;
    }
    if (m.id === "130") {
      if (m.status === "revisar") return muted(c.amt130Review);
      return <span>{c.amtEstimate}: {eur(est.res130)}</span>;
    }
    if (m.id === "100") {
      return (
        <span className="block text-right">
          <span className="block text-xs font-semibold text-muted">{c.amt100Advanced}</span>
          <span className="block">{c.amt100Paid130}: {eur(est.paid130Ytd)}{est.retencionesYtd > 0 ? ` · ${c.amt100Withheld}: ${eur(est.retencionesYtd)}` : ""}</span>
          <span className="block text-xs font-medium text-muted">{c.amt100Note}</span>
        </span>
      );
    }
    if (m.id === "111" || m.id === "115") return muted(c.amtDepends);
    return muted(c.amtNoPayment);
  }

  function quarterTotal(): React.ReactNode {
    if (!est.hasData) return <span className="text-sm text-white/90">{c.amtNoData}</span>;
    const m130 = plan?.trimestrales.find((x) => x.id === "130");
    const pay130 = m130 && m130.status !== "revisar" ? est.res130 : 0;
    const total = round2(Math.max(0, est.res303) + pay130);
    return (
      <span className="text-right">
        <span className="block text-lg font-extrabold tabular text-lime">{eur(total)}</span>
        {est.res303 < 0 ? <span className="block text-xs text-white/90">{c.amtRefundNote(eur(est.res303))}</span> : null}
        {m130 && m130.status === "revisar" ? <span className="block text-xs text-white/90">{c.amt130ReviewNote}</span> : null}
      </span>
    );
  }

  function Figures() {
    const s = snapshot;
    const empty = s.cobradoYear === 0 && s.gastosYear === 0 && s.crypto.opsCount === 0;
    const Row = ({ label, q, y }: { label: string; q: number; y: number }) => (
      <tr className="border-t border-line">
        <td className="py-1.5 pr-3">{label}</td>
        <td className="py-1.5 pr-3 text-right tabular">{eur(q)}</td>
        <td className="py-1.5 text-right tabular">{eur(y)}</td>
      </tr>
    );
    return (
      <section className="paper-card rounded-2xl border border-[#D6E8F3] p-5">
        <h2 className="font-display text-xl text-[#1D4F75]">{c.figuresTitle}</h2>
        {empty ? <p className="mt-2 text-sm text-muted">{c.figuresEmpty}</p> : null}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[20rem] text-left text-sm text-ink-soft">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-1.5 pr-3 font-medium"></th>
                <th className="py-1.5 pr-3 text-right font-medium">{c.figuresQuarter} {s.quarter.label}</th>
                <th className="py-1.5 text-right font-medium">{c.figuresYear} {s.year}</th>
              </tr>
            </thead>
            <tbody>
              <Row label={c.figCobrado} q={s.cobradoQuarter} y={s.cobradoYear} />
              <Row label={c.figGastos} q={s.gastosQuarter} y={s.gastosYear} />
              <Row label={c.figRcUe} q={s.rcUeBaseQuarter} y={s.rcUeBaseYear} />
              <Row label={c.figRcNoUe} q={s.rcNoUeBaseQuarter} y={s.rcNoUeBaseYear} />
            </tbody>
          </table>
        </div>
        {s.m130 ? (
          <div className="mt-3 rounded-xl bg-[#F0F7FC] px-3 py-2 text-sm text-ink-soft">
            <p className="font-medium text-ink">{c.fig130} · {s.quarter.label}</p>
            <ul className="mt-1 space-y-0.5">
              <li>{c.fig130Ingresos}: <span className="tabular">{eur(s.m130.ingresosYtd)}</span></li>
              <li>{c.fig130Gastos}: <span className="tabular">{eur(s.m130.gastosYtd)}</span></li>
              <li>{c.fig130Cuota}: <span className="tabular">{eur(s.m130.cuota20)}</span></li>
            </ul>
          </div>
        ) : null}
        {cryptoUser && s.crypto.opsCount ? (
          <ul className="mt-3 space-y-0.5 text-sm text-ink-soft">
            <li>{c.figCryptoAirdrops}: <span className="tabular">{eur(s.crypto.airdropEur)}</span> ({s.crypto.airdropCount})</li>
            <li>{c.figCryptoSales}: <span className="tabular">{eur(s.crypto.salesEur)}</span> ({s.crypto.salesCount})</li>
          </ul>
        ) : null}
        <p className="mt-3 flex flex-wrap gap-3 text-sm">
          <Link href="/panel" className="text-terracotta underline underline-offset-2">{c.figuresLinks.panel}</Link>
          <Link href="/gastos" className="text-terracotta underline underline-offset-2">{c.figuresLinks.gastos}</Link>
          {cryptoUser ? <Link href="/cripto" className="text-terracotta underline underline-offset-2">{c.figuresLinks.cripto}</Link> : null}
        </p>
      </section>
    );
  }

  function Chat() {
    return (
      <section id="chat" className="paper-card mt-6 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl">{c.chatTitle}</h2>
          {chat.length ? (
            <button type="button" onClick={() => { setChat([]); setChatState("idle"); }} className="text-xs text-muted underline underline-offset-2">
              {c.chatClear}
            </button>
          ) : null}
        </div>
        <p className="mt-1 text-sm text-muted">{c.chatIntro}</p>
        <p className="mt-1 text-xs text-muted">{done ? c.chatContextQuiz : c.chatContextNoQuiz}</p>

        <div className="mt-3 flex flex-wrap gap-2">
          {(cryptoUser ? c.chips : c.chipsNoCrypto).map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => send(chip)}
              disabled={chatState === "sending"}
              className="rounded-full border border-line bg-paper-2/50 px-3 py-1.5 text-left text-xs text-ink-soft hover:border-olive/60 disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>

        {chat.length ? (
          <div className="mt-4 space-y-3">
            {chat.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === "user" ? "bg-olive text-[#f6f3ec]" : "border border-line bg-card text-ink-soft"
                }`}>
                  {m.content}
                </div>
              </div>
            ))}
            {chatState === "sending" ? <p className="text-xs text-muted">{c.chatThinking}</p> : null}
            <div ref={endRef} />
          </div>
        ) : null}

        {chatState === "unavailable" ? (
          <p className="mt-3 rounded-xl border border-[#D8E0DC] bg-[#E9F9DC] px-3 py-2 text-sm text-ink-soft">{c.chatUnavailable}</p>
        ) : null}
        {chatState === "error" ? (
          <p className="mt-3 rounded-xl border border-line bg-paper-2/50 px-3 py-2 text-sm text-ink-soft">{c.chatError}</p>
        ) : null}
        {chatState === "paywall" ? (
          <p className="mt-3 rounded-xl border border-line bg-paper-2/50 px-3 py-2 text-sm text-ink-soft">
            {c.chatPaywall}{" "}
            <Link href="/billing" className="text-terracotta underline underline-offset-2">{c.chatPaywallCta}</Link>
          </p>
        ) : null}

        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => { e.preventDefault(); void send(input); }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={c.chatPlaceholder}
            maxLength={1500}
            className="min-w-0 flex-1 rounded-xl border border-line bg-card px-3 py-2.5 text-sm text-ink placeholder:text-muted/70"
          />
          <button
            type="submit"
            disabled={!input.trim() || chatState === "sending"}
            className="rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-[#f6f3ec] disabled:opacity-40"
          >
            {c.chatSend}
          </button>
        </form>
      </section>
    );
  }

  if (!done) return renderStep();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-2 sm:py-4">
      {plan ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-display text-xl sm:text-2xl">{c.resultsTitle}</h1>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setDone(false); setStep(0); }} className="rounded-xl border border-line px-3 py-2 text-sm text-ink-soft hover:bg-paper-2">
                {c.editAnswers}
              </button>
              <button type="button" onClick={redo} className="rounded-xl border border-line px-3 py-2 text-sm text-ink-soft hover:bg-paper-2">
                {c.redo}
              </button>
            </div>
          </div>
          <div className="rounded-2xl border border-forest/15 bg-lime-mist px-4 py-3 text-sm leading-relaxed text-forest">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em]">{c.irpfTitle}</p>
            <p>{irpfExplanation(answers, locale)}</p>
          </div>

          <div className="flex gap-1 rounded-full bg-paper-2 p-1 md:hidden" role="tablist">
            {(["q", "a"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={resultsTab === t}
                onClick={() => setResultsTab(t)}
                className={`flex-1 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-bold transition-colors ${resultsTab === t ? (t === "q" ? "bg-[#0F5F56] text-white" : "bg-[#4338A8] text-white") : (t === "q" ? "bg-[#EAF7F3] text-[#0B554C]" : "bg-[#EFF0FC] text-[#3730A3]")}`}
              >
                {t === "q" ? c.quarterly : c.annual} ({t === "q" ? plan.trimestrales.length : plan.anuales.length})
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 md:items-start">
            <div className={resultsTab === "q" ? "rounded-[1.5rem] border border-[#BFE3D8] bg-[#F0FAF6] p-2.5 sm:p-3" : "hidden md:block md:rounded-[1.5rem] md:border md:border-[#BFE3D8] md:bg-[#F0FAF6] md:p-3"}>
              <h3 className="mb-2.5 hidden rounded-xl bg-[#D9F1E9] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B554C] md:block">{c.quarterly} ({plan.trimestrales.length})</h3>
              <div className="grid gap-2">{plan.trimestrales.map((m) => <ModeloCard key={m.id} m={m} amount={amountFor(m)} />)}</div>
              <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-[#0F5F56] px-4 py-3 text-white">
                <span className="text-sm font-bold">{c.amtQuarterTotal} · {est.label}<span className="block text-[11px] font-medium text-white/90">{c.amtEstimateLabel}</span></span>
                {quarterTotal()}
              </div>
            </div>
            <div className={resultsTab === "a" ? "rounded-[1.5rem] border border-[#D5D8F4] bg-[#F5F5FD] p-2.5 sm:p-3" : "hidden md:block md:rounded-[1.5rem] md:border md:border-[#D5D8F4] md:bg-[#F5F5FD] md:p-3"}>
              <h3 className="mb-2.5 hidden rounded-xl bg-[#E5E7FB] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#3730A3] md:block">{c.annual} ({plan.anuales.length})</h3>
              <div className="grid gap-2">{plan.anuales.map((m) => <ModeloCard key={m.id} m={m} amount={amountFor(m)} />)}</div>
            </div>
          </div>

          {plan.notes.length ? (
            <details className="group rounded-2xl border border-[#F0DDB0] border-l-4 border-l-[#D99A1E] bg-[#FFF9EB] px-4 py-3 text-sm text-ink-soft">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[#75470B] [&::-webkit-details-marker]:hidden">
                {c.notesTitle} ({plan.notes.length})
                <span className="transition-transform group-open:rotate-180" aria-hidden>⌄</span>
              </summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {plan.notes.map((n) => <li key={n}>{c.notes[n]}</li>)}
              </ul>
            </details>
          ) : null}
          <details className="group rounded-2xl">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl border border-[#C9E1F2] border-l-4 border-l-[#3B82B8] bg-[#F0F7FC] px-4 py-3 font-semibold text-[#1D4F75] [&::-webkit-details-marker]:hidden">
              {c.figuresTitle}
              <span className="transition-transform group-open:rotate-180" aria-hidden>⌄</span>
            </summary>
            <div className="mt-2"><Figures /></div>
          </details>
        </div>
      ) : null}

      {done && (welcome || invoices.length === 0) ? (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-olive/25 bg-olive-mist px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg text-olive">{c.welcomeDoneTitle}</p>
            <p className="mt-1 text-sm text-ink-soft">{c.welcomeDoneBody}</p>
          </div>
          <Link
            href="/panel"
            onClick={() => markQuizOnboardingDone(userId)}
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-forest transition-colors hover:bg-lime-hover"
          >
            {c.welcomeGoPanel} →
          </Link>
        </div>
      ) : null}

      <Chat />

      <p className="mt-5 text-center text-xs leading-relaxed text-muted">{c.disclaimer}</p>
    </div>
  );
}
