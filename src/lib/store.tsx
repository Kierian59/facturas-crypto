"use client";

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from "react";
import { useAuth } from "@clerk/nextjs";
import type { Client, CryptoOperation, CryptoPayment, Database, Expense, Invoice, Settings } from "./types";
import { emptyDatabase, emptySettings } from "./types";
import { loadDb, parseImport } from "./storage";
import { padSeq, uid, isoDate } from "./format";
import { canLoadSample, buildSample } from "./sample";
import { dict, type Dict } from "./i18n";
import { invoiceHuella } from "./aeat";
import { IMPORT_FLAG, fetchMe, putMe, postImport } from "./store-api";
import type { SubscriptionInfo } from "./store-api";

type Store = {
  ready: boolean; saving: boolean;
  /** Dernière sauvegarde échouée (status HTTP, 0 = réseau) ; null si tout est enregistré. */
  saveError: number | null;
  /** Renvoie la dernière version au serveur. */
  retrySave: () => void;
  db: Database; settings: Settings; clients: Client[]; invoices: Invoice[]; expenses: Expense[];
  upsertExpense: (e: Expense) => void;
  deleteExpense: (id: string) => void;
  cryptoOps: CryptoOperation[];
  upsertCryptoOp: (o: CryptoOperation) => void;
  deleteCryptoOp: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setWallets: (wallets: Settings["wallets"]) => void;
  completeOnboarding: (s: Settings) => void;
  upsertClient: (c: Client) => void;
  deleteClient: (id: string) => void;
  upsertInvoice: (inv: Invoice) => void;
  emitInvoice: (id: string) => Promise<{ ok: true; number: string } | { ok: false; error: string }>;
  recordPayment: (id: string, payment: CryptoPayment, cobroDate: string) => { ok: true } | { ok: false; error: string };
  duplicateInvoice: (id: string) => Invoice | null;
  deleteInvoice: (id: string, opts?: { force?: boolean }) => void;
  loadSample: () => { ok: true } | { ok: false; error: string };
  exportData: () => string;
  importData: (text: string) => { ok: true } | { ok: false; error: string };
  resetAll: () => void;
  sampleAvailable: boolean;
  subscription: SubscriptionInfo | null;
  refreshSubscription: () => Promise<void>;
  /** false cuando el ensayo terminó y no hay suscripción activa (solo lectura). */
  canWrite: boolean;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [db, setDb] = useState<Database>(emptyDatabase);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const dbRef = useRef(db);
  const saveGen = useRef(0);
  const skipPersist = useRef(true);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);

  const [saveError, setSaveError] = useState<number | null>(null);
  // Sauvegardes en file : une seule requête PUT à la fois, et chaque envoi prend la dernière
  // version (dbRef). Avant, deux sauvegardes rapprochées partaient en parallèle et la plus
  // ancienne pouvait arriver en dernier et écraser la plus récente.
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const persist = useCallback((next: Database) => {
    void next;
    const gen = ++saveGen.current;
    setSaving(true);
    const run = saveChain.current.then(async () => {
      const r = await putMe(dbRef.current);
      if (!r.ok) console.error("Echec sauvegarde /api/me", r.status);
      if (gen === saveGen.current) {
        setSaveError(r.ok ? null : r.status || 0);
        setSaving(false);
      } else if (r.ok) {
        // une sauvegarde plus récente est en cours ; on n'efface pas une erreur tant qu'elle n'a pas réussi
      }
    });
    saveChain.current = run.catch(() => undefined);
    return run;
  }, []);

  const mutate = useCallback((fn: (prev: Database) => Database) => {
    const next = fn(dbRef.current);
    dbRef.current = next;
    setDb(next);
    if (!skipPersist.current) void persist(next);
  }, [persist]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) { setReady(false); return; }
    let cancelled = false;
    (async () => {
      skipPersist.current = true;
      const remote = await fetchMe();
      if (cancelled) return;
      let next = remote
        ? { version: 2 as const, settings: remote.settings, clients: remote.clients, invoices: remote.invoices, expenses: remote.expenses ?? [], cryptoOps: remote.cryptoOps ?? [] }
        : emptyDatabase();
      const isNew = Boolean(remote?.isNew);
      setSubscription(remote?.subscription ?? null);
      const alreadyImported = typeof window !== "undefined" && window.localStorage.getItem(IMPORT_FLAG) === "1";
      if (isNew && !alreadyImported) {
        const local = loadDb();
        if (local.settings.onboarded || local.clients.length > 0 || local.invoices.length > 0) {
          const imported = await postImport(local);
          if (imported && imported.imported !== false) {
            next = { version: 2, settings: imported.settings, clients: imported.clients, invoices: imported.invoices, expenses: imported.expenses ?? [], cryptoOps: imported.cryptoOps ?? [] };
          }
          window.localStorage.setItem(IMPORT_FLAG, "1");
        }
      }
      if (cancelled) return;
      dbRef.current = next;
      setDb(next);
      setReady(true);
      skipPersist.current = false;
    })();
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn]);

  const refreshSubscription = useCallback(async () => {
    const remote = await fetchMe();
    if (remote?.subscription) setSubscription(remote.subscription);
  }, []);
  const canWrite = subscription?.access !== "expired";

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    mutate((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, [mutate]);

  const setWallets = useCallback((wallets: Settings["wallets"]) => {
    mutate((d) => ({ ...d, settings: { ...d.settings, wallets } }));
  }, [mutate]);

  const completeOnboarding = useCallback((s: Settings) => {
    mutate(() => ({ version: 2, settings: { ...s, onboarded: true }, clients: [], invoices: [], expenses: [] }));
  }, [mutate]);

  const upsertClient = useCallback((c: Client) => {
    mutate((d) => {
      const i = d.clients.findIndex((x) => x.id === c.id);
      return { ...d, clients: i === -1 ? [...d.clients, c] : d.clients.map((x) => (x.id === c.id ? c : x)) };
    });
  }, [mutate]);

  const deleteClient = useCallback((id: string) => {
    mutate((d) => ({ ...d, clients: d.clients.filter((c) => c.id !== id) }));
  }, [mutate]);

  const upsertInvoice = useCallback((inv: Invoice) => {
    mutate((d) => {
      const i = d.invoices.findIndex((x) => x.id === inv.id);
      return { ...d, invoices: i === -1 ? [...d.invoices, inv] : d.invoices.map((x) => (x.id === inv.id ? inv : x)) };
    });
  }, [mutate]);

  const upsertExpense = useCallback((e: Expense) => {
    mutate((d) => {
      const list = d.expenses ?? [];
      const i = list.findIndex((x) => x.id === e.id);
      return { ...d, expenses: i === -1 ? [...list, e] : list.map((x) => (x.id === e.id ? e : x)) };
    });
  }, [mutate]);

  const deleteExpense = useCallback((id: string) => {
    // La pièce jointe (ProofFile) est purgée côté serveur à la sauvegarde.
    mutate((d) => ({ ...d, expenses: (d.expenses ?? []).filter((x) => x.id !== id) }));
  }, [mutate]);

  const upsertCryptoOp = useCallback((o: CryptoOperation) => {
    mutate((d) => {
      const list = d.cryptoOps ?? [];
      const i = list.findIndex((x) => x.id === o.id);
      return { ...d, cryptoOps: i === -1 ? [...list, o] : list.map((x) => (x.id === o.id ? o : x)) };
    });
  }, [mutate]);

  const deleteCryptoOp = useCallback((id: string) => {
    mutate((d) => ({ ...d, cryptoOps: (d.cryptoOps ?? []).filter((x) => x.id !== id) }));
  }, [mutate]);

  const emitInvoice = useCallback(async (id: string) => {
    const d = dbRef.current;
    const t = dict(d.settings.locale);
    const inv = d.invoices.find((x) => x.id === id);
    if (!inv) return { ok: false as const, error: t.errors.invoiceNotFound };
    if (inv.status !== "brouillon") return { ok: false as const, error: t.errors.onlyDrafts };
    const number = `${d.settings.seriesPrefix}${padSeq(d.settings.nextSeq)}`;
    const now = isoDate();
    const issueDate = inv.issueDate || now;
    const huella = await invoiceHuella({ ...inv, number, issueDate }, d.settings.nif);
    let result: { ok: true; number: string } | { ok: false; error: string } = { ok: true, number };
    mutate((prev) => {
      const current = prev.invoices.find((x) => x.id === id);
      if (!current || current.status !== "brouillon") {
        result = { ok: false, error: dict(prev.settings.locale).errors.onlyDrafts };
        return prev;
      }
      return {
        ...prev,
        settings: { ...prev.settings, nextSeq: prev.settings.nextSeq + 1 },
        invoices: prev.invoices.map((x) =>
          x.id === id
            ? { ...x, number, status: "emise" as const, issueDate: x.issueDate || now, huella, updatedAt: now }
            : x,
        ),
      };
    });
    return result;
  }, [mutate]);

  const recordPayment = useCallback((id: string, payment: CryptoPayment, cobroDate: string) => {
    let result: { ok: true } | { ok: false; error: string } = { ok: true };
    mutate((d) => {
      const t = dict(d.settings.locale);
      if (!payment.eurEquivalent || payment.eurEquivalent <= 0) {
        result = { ok: false, error: t.errors.eurRequired };
        return d;
      }
      const inv = d.invoices.find((x) => x.id === id);
      if (!inv || inv.status === "brouillon") {
        result = { ok: false, error: t.errors.invoiceDraft };
        return d;
      }
      return {
        ...d,
        invoices: d.invoices.map((x) =>
          x.id === id
            ? { ...x, status: "cobrada" as const, payment, cobroDate: cobroDate || isoDate(), updatedAt: isoDate() }
            : x,
        ),
      };
    });
    return result;
  }, [mutate]);

  const duplicateInvoice = useCallback((id: string) => {
    let copy: Invoice | null = null;
    mutate((d) => {
      const inv = d.invoices.find((x) => x.id === id);
      if (!inv) return d;
      const now = isoDate();
      copy = {
        ...inv, id: uid("inv"), number: null, status: "brouillon", issueDate: now, serviceDate: now,
        dueDate: inv.dueDate, cobroDate: "", payment: null, cryptoProof: null, huella: "",
        source: "", importFile: null,
        items: inv.items.map((it) => ({ ...it, id: uid("li") })), createdAt: now, updatedAt: now,
      };
      return { ...d, invoices: [...d.invoices, copy] };
    });
    return copy;
  }, [mutate]);

  const deleteInvoice = useCallback((id: string, opts?: { force?: boolean }) => {
    mutate((d) => {
      const inv = d.invoices.find((x) => x.id === id);
      if (!inv || (inv.status !== "brouillon" && !opts?.force)) return d;
      return { ...d, invoices: d.invoices.filter((x) => x.id !== id) };
    });
  }, [mutate]);

  const loadSample = useCallback(() => {
    let result: { ok: true } | { ok: false; error: string } = { ok: true };
    mutate((d) => {
      if (!canLoadSample(d)) {
        result = { ok: false, error: dict(d.settings.locale).errors.sampleSkipped };
        return d;
      }
      return buildSample(d.settings.locale ?? "es");
    });
    return result;
  }, [mutate]);

  const exportData = useCallback(() => JSON.stringify(db, null, 2), [db]);

  const importData = useCallback((text: string) => {
    try {
      const parsed = parseImport(text);
      const next = {
        ...parsed,
        expenses: parsed.expenses ?? dbRef.current.expenses ?? [],
        cryptoOps: parsed.cryptoOps ?? dbRef.current.cryptoOps ?? [],
      };
      dbRef.current = next;
      setDb(next);
      void persist(next);
      return { ok: true as const };
    } catch {
      return { ok: false as const, error: dict("es").errors.badJson };
    }
  }, [persist]);

  const resetAll = useCallback(() => {
    const empty = { version: 2 as const, settings: emptySettings(), clients: [] as Client[], invoices: [] as Invoice[], expenses: [] as Expense[], cryptoOps: [] as CryptoOperation[] };
    dbRef.current = empty;
    setDb(empty);
    void persist(empty);
  }, [persist]);

  const value = useMemo<Store>(() => ({
    ready, saving, saveError, retrySave: () => { if (!skipPersist.current) void persist(dbRef.current); }, db, settings: db.settings, clients: db.clients, invoices: db.invoices, expenses: db.expenses ?? [],
    cryptoOps: db.cryptoOps ?? [], upsertCryptoOp, deleteCryptoOp,
    upsertExpense, deleteExpense,
    updateSettings, setWallets, completeOnboarding, upsertClient, deleteClient, upsertInvoice,
    emitInvoice, recordPayment, duplicateInvoice, deleteInvoice, loadSample, exportData, importData, resetAll,
    sampleAvailable: canLoadSample(db),
    subscription, refreshSubscription, canWrite,
  }), [subscription, refreshSubscription, canWrite, ready, saving, saveError, db, updateSettings, setWallets, completeOnboarding, upsertClient, deleteClient, upsertInvoice, emitInvoice, recordPayment, duplicateInvoice, deleteInvoice, loadSample, exportData, importData, resetAll, upsertExpense, deleteExpense, upsertCryptoOp, deleteCryptoOp]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore hors StoreProvider");
  return ctx;
}

export function useT(): Dict {
  return dict(useStore().settings.locale);
}
