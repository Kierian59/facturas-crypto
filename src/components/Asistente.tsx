"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { markQuizOnboardingDone } from "@/lib/quiz-onboarding";
import { formatEur, isoDate } from "@/lib/format";
import { PageTitle } from "@/components/ui";
import { asistenteCopy } from "@/lib/asistente-i18n";
import {
  EMPTY_ANSWERS, QUIZ_STEPS, buildSnapshot, computePlan, isStepAnswered, suggestAnswers,
  type ClientZone, type ModeloResult, type QuizAnswers,
} from "@/lib/tax-quiz";

const STORAGE_KEY = "facturas-crypto-asistente-quiz-v1";

type ChatMsg = { role: "user" | "assistant"; content: string };
type ChatState = "idle" | "sending" | "unavailable" | "error" | "paywall";

function loadSaved(): { answers: QuizAnswers; done: boolean } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { answers?: Partial<QuizAnswers>; done?: boolean };
    return { answers: { ...EMPTY_ANSWERS, ...(p.answers ?? {}) }, done: !!p.done };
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
    router.push("/");
  }
  const locale = settings.locale === "fr" ? "fr" : "es";
  const c = asistenteCopy(locale);

  const [answers, setAnswers] = useState<QuizAnswers>(EMPTY_ANSWERS);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [hydrated, setHydrated] = useState(false);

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
        criptoAirdropsEur: snapshot.crypto.airdropEur,
        criptoVentasSwapsEur: snapshot.crypto.salesEur,
        criptoOperaciones: snapshot.crypto.opsCount,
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
  function OptionButton({ selected, label, hint, onClick, multi }: { selected: boolean; label: string; hint?: string; onClick: () => void; multi?: boolean }) {
    return (
      <button
        type="button"
        role={multi ? "checkbox" : "radio"}
        aria-checked={selected}
        onClick={onClick}
        className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
          selected ? "border-olive bg-olive-mist text-ink" : "border-line bg-card text-ink-soft hover:border-olive/50"
        }`}
      >
        <span className={`grid h-5 w-5 shrink-0 place-items-center border ${multi ? "rounded-md" : "rounded-full"} ${selected ? "border-olive bg-olive text-white" : "border-line"}`}>
          {selected ? "✓" : ""}
        </span>
        <span>
          <span className="font-medium">{label}</span>
          {hint ? <span className="block text-xs text-muted">{hint}</span> : null}
        </span>
      </button>
    );
  }

  function Suggestion({ text, onUse, active }: { text: string; onUse: () => void; active: boolean }) {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-sand/60 bg-[#fbf3e2] px-3 py-2 text-xs text-ink-soft">
        <span>💡 <strong>{c.suggested}:</strong> {text}</span>
        {!active ? (
          <button type="button" onClick={onUse} className="font-medium text-terracotta underline underline-offset-2">
            {c.useSuggestion}
          </button>
        ) : null}
      </div>
    );
  }

  const zoneLabel = (z: ClientZone) => c.clientOpts.find((o) => o.value === z)?.label ?? z;

  function renderStep() {
    const q = c.questions[step];
    let body: React.ReactNode = null;
    let suggestion: React.ReactNode = null;

    if (step === 0) {
      const toggle = (z: ClientZone) =>
        setAnswers((a) => ({ ...a, clients: a.clients.includes(z) ? a.clients.filter((x) => x !== z) : [...a.clients, z] }));
      body = (
        <div className="grid gap-2">
          {c.clientOpts.map((o) => (
            <OptionButton key={o.value} multi selected={answers.clients.includes(o.value)} label={o.label} hint={o.hint} onClick={() => toggle(o.value)} />
          ))}
        </div>
      );
      const s = suggestions.clients;
      if (s?.length) {
        const same = s.length === answers.clients.length && s.every((z) => answers.clients.includes(z));
        suggestion = <Suggestion text={s.map(zoneLabel).join(", ")} active={same} onUse={() => setAnswers((a) => ({ ...a, clients: s }))} />;
      }
    } else if (step === 1 || step === 3 || step === 4 || step === 5) {
      const key = step === 1 ? "retention70" : step === 3 ? "rent" : step === 4 ? "staff" : "crypto";
      body = (
        <div className="grid gap-2 sm:grid-cols-2">
          {c.yesNo.map((o) => (
            <OptionButton key={o.value} selected={answers[key] === o.value} label={o.label} onClick={() => setAnswers((a) => ({ ...a, [key]: o.value }))} />
          ))}
        </div>
      );
      if (step === 1 && suggestions.retention70) {
        const s = suggestions.retention70;
        const pct = snapshot.detected.irpfSharePct;
        suggestion = (
          <Suggestion
            text={`${pct} % ${locale === "fr" ? "de ta base facturée cette année a une retenue IRPF" : "de tu base facturada este año lleva retención de IRPF"}`}
            active={answers.retention70 === s}
            onUse={() => setAnswers((a) => ({ ...a, retention70: s }))}
          />
        );
      }
      if (step === 5 && suggestions.crypto) {
        suggestion = (
          <Suggestion
            text={`${snapshot.crypto.opsCount} ${locale === "fr" ? "opération(s) crypto enregistrée(s) dans Cripto cette année" : "operación(es) cripto registradas en Cripto este año"}`}
            active={answers.crypto === "yes"}
            onUse={() => setAnswers((a) => ({ ...a, crypto: "yes" }))}
          />
        );
      }
    } else if (step === 2) {
      body = (
        <div className="grid gap-2 sm:grid-cols-2">
          {c.foreignOpts.map((o) => (
            <OptionButton key={o.value} selected={answers.foreignExpenses === o.value} label={o.label} onClick={() => setAnswers((a) => ({ ...a, foreignExpenses: o.value }))} />
          ))}
        </div>
      );
      const s = suggestions.foreignExpenses;
      if (s) {
        suggestion = (
          <Suggestion
            text={c.foreignOpts.find((o) => o.value === s)?.label ?? s}
            active={answers.foreignExpenses === s}
            onUse={() => setAnswers((a) => ({ ...a, foreignExpenses: s }))}
          />
        );
      }
    } else if (step === 6) {
      body = (
        <div className="grid gap-2 sm:grid-cols-3">
          {c.over50kOpts.map((o) => (
            <OptionButton key={o.value} selected={answers.over50k === o.value} label={o.label} onClick={() => setAnswers((a) => ({ ...a, over50k: o.value }))} />
          ))}
        </div>
      );
    }

    const answered = isStepAnswered(answers, step);
    const last = step === QUIZ_STEPS - 1;

    return (
      <section className="paper-card rounded-2xl p-5 md:p-6">
        <div className="flex items-center justify-between text-xs text-muted">
          <span className="uppercase tracking-[0.16em] text-terracotta">{c.quizTitle}</span>
          <span className="tabular">{c.stepOf(step + 1, QUIZ_STEPS)}</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-2">
          <div className="h-full rounded-full bg-olive transition-all" style={{ width: `${((step + (answered ? 1 : 0)) / QUIZ_STEPS) * 100}%` }} />
        </div>
        <h2 className="mt-5 font-display text-xl leading-tight md:text-2xl">{q.title}</h2>
        {q.help ? <p className="mt-1.5 text-sm text-muted">{q.help}</p> : null}
        {step === 0 ? <p className="mt-1 text-xs text-muted">{c.multiHint}</p> : null}
        <div className="mt-4">{body}</div>
        {suggestion}
        <div className="mt-6 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="rounded-xl border border-line px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-2 disabled:opacity-40"
          >
            ← {c.back}
          </button>
          <button
            type="button"
            disabled={!answered}
            onClick={() => (last ? setDone(true) : setStep((s) => s + 1))}
            className="rounded-xl bg-terracotta px-5 py-2.5 text-sm font-medium text-[#fbf6ee] hover:bg-terracotta-deep disabled:opacity-40"
          >
            {last ? c.seeResults : c.next} →
          </button>
        </div>
      </section>
    );
  }

  function ModeloCard({ m }: { m: ModeloResult }) {
    const ok = m.status === "obligatorio";
    return (
      <article className="rounded-2xl border border-line bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="font-display text-lg leading-tight">{c.names[m.id]}</h3>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide ${ok ? "bg-olive-mist text-olive" : "bg-[#fbf3e2] text-terracotta"}`}>
            {ok ? c.obligatorio : c.revisar}
          </span>
        </div>
        <p className="mt-3 text-[11px] uppercase tracking-wide text-muted">{c.why}</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-soft">
          {m.reasons.filter((r) => c.reasons[r]).map((r) => <li key={r}>{c.reasons[r]}</li>)}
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
      </article>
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
      <section className="paper-card rounded-2xl p-5">
        <h2 className="font-display text-xl">{c.figuresTitle}</h2>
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
          <div className="mt-3 rounded-xl bg-paper-2/50 px-3 py-2 text-sm text-ink-soft">
            <p className="font-medium text-ink">{c.fig130} · {s.quarter.label}</p>
            <ul className="mt-1 space-y-0.5">
              <li>{c.fig130Ingresos}: <span className="tabular">{eur(s.m130.ingresosYtd)}</span></li>
              <li>{c.fig130Gastos}: <span className="tabular">{eur(s.m130.gastosYtd)}</span></li>
              <li>{c.fig130Cuota}: <span className="tabular">{eur(s.m130.cuota20)}</span></li>
            </ul>
          </div>
        ) : null}
        {s.crypto.opsCount ? (
          <ul className="mt-3 space-y-0.5 text-sm text-ink-soft">
            <li>{c.figCryptoAirdrops}: <span className="tabular">{eur(s.crypto.airdropEur)}</span> ({s.crypto.airdropCount})</li>
            <li>{c.figCryptoSales}: <span className="tabular">{eur(s.crypto.salesEur)}</span> ({s.crypto.salesCount})</li>
          </ul>
        ) : null}
        <p className="mt-3 flex flex-wrap gap-3 text-sm">
          <Link href="/" className="text-terracotta underline underline-offset-2">{c.figuresLinks.panel}</Link>
          <Link href="/gastos" className="text-terracotta underline underline-offset-2">{c.figuresLinks.gastos}</Link>
          <Link href="/cripto" className="text-terracotta underline underline-offset-2">{c.figuresLinks.cripto}</Link>
        </p>
      </section>
    );
  }

  function Chat() {
    return (
      <section id="chat" className="paper-card mt-6 rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl md:text-2xl">{c.chatTitle}</h2>
          {chat.length ? (
            <button type="button" onClick={() => { setChat([]); setChatState("idle"); }} className="text-xs text-muted underline underline-offset-2">
              {c.chatClear}
            </button>
          ) : null}
        </div>
        <p className="mt-1 text-sm text-muted">{c.chatIntro}</p>
        <p className="mt-1 text-xs text-muted">{done ? c.chatContextQuiz : c.chatContextNoQuiz}</p>

        <div className="mt-3 flex flex-wrap gap-2">
          {c.chips.map((chip) => (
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
          <p className="mt-3 rounded-xl border border-sand/60 bg-[#fbf3e2] px-3 py-2 text-sm text-ink-soft">{c.chatUnavailable}</p>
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

  return (
    <div>
      {welcome && !done ? (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-olive/30 bg-olive px-5 py-4 text-[#f6f3ec] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg">{c.welcomeTitle}</p>
            <p className="mt-1 text-sm opacity-90">{c.welcomeBody}</p>
          </div>
          <button type="button" onClick={skipWelcome} className="shrink-0 self-start text-sm underline underline-offset-2 opacity-90 hover:opacity-100 sm:self-center">
            {c.welcomeSkip}
          </button>
        </div>
      ) : null}

      <PageTitle kicker={c.kicker} title={c.title} />
      <p className="-mt-2 mb-4 text-sm leading-relaxed text-ink-soft">{c.intro}</p>
      <div className="mb-5 rounded-2xl border border-sand/60 bg-[#fbf3e2] px-4 py-3 text-sm leading-relaxed text-ink-soft">
        <strong className="text-ink">{c.disclaimerTitle}:</strong> {c.disclaimer}
      </div>

      {!done ? (
        renderStep()
      ) : plan ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl">{c.resultsTitle}</h2>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setDone(false); setStep(0); }} className="rounded-xl border border-line px-3 py-2 text-sm text-ink-soft hover:bg-paper-2">
                {c.editAnswers}
              </button>
              <button type="button" onClick={redo} className="rounded-xl border border-line px-3 py-2 text-sm text-ink-soft hover:bg-paper-2">
                {c.redo}
              </button>
            </div>
          </div>
          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <div className="space-y-5">
              <div>
                <h3 className="mb-2 text-[11px] uppercase tracking-[0.18em] text-terracotta">{c.quarterly}</h3>
                <div className="grid gap-3">{plan.trimestrales.map((m) => <ModeloCard key={m.id} m={m} />)}</div>
              </div>
              <div>
                <h3 className="mb-2 text-[11px] uppercase tracking-[0.18em] text-terracotta">{c.annual}</h3>
                <div className="grid gap-3">{plan.anuales.map((m) => <ModeloCard key={m.id} m={m} />)}</div>
              </div>
              {plan.notes.length ? (
                <div className="rounded-2xl border border-line bg-paper-2/40 px-4 py-3 text-sm text-ink-soft">
                  <p className="font-medium text-ink">{c.notesTitle}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {plan.notes.map((n) => <li key={n}>{c.notes[n]}</li>)}
                  </ul>
                </div>
              ) : null}
            </div>
            <Figures />
          </div>
        </div>
      ) : null}

      {done && (welcome || invoices.length === 0) ? (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-olive/25 bg-olive-mist px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg text-olive">{c.welcomeDoneTitle}</p>
            <p className="mt-1 text-sm text-ink-soft">{c.welcomeDoneBody}</p>
          </div>
          <Link
            href="/"
            onClick={() => markQuizOnboardingDone(userId)}
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-terracotta px-4 py-2.5 text-sm font-medium text-[#fbf6ee] hover:bg-terracotta-deep"
          >
            {c.welcomeGoPanel} →
          </Link>
        </div>
      ) : null}

      <Chat />

      <p className="mt-6 text-xs leading-relaxed text-muted">{c.disclaimer}</p>
    </div>
  );
}
