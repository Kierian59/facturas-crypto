"use client";

import type { Database } from "./types";

export type SubscriptionInfo = {
  access: "owner" | "active" | "trialing" | "expired";
  status: string;
  daysLeft: number;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasStripeCustomer: boolean;
  stripeConfigured: boolean;
};

export const IMPORT_FLAG = "facturas-crypto-imported-v1";

export async function fetchMe(): Promise<(Database & { isNew?: boolean; subscription?: SubscriptionInfo }) | null> {
  const res = await fetch("/api/me", { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as Database & { isNew?: boolean; subscription?: SubscriptionInfo };
}

/** Résultat d'une sauvegarde : status 0 = erreur réseau. */
export type PutResult = { ok: boolean; status: number };

export async function putMe(db: Database): Promise<PutResult> {
  try {
    const res = await fetch("/api/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(db),
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

export async function postImport(db: Database): Promise<(Database & { imported?: boolean }) | null> {
  const res = await fetch("/api/me", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(db),
  });
  if (!res.ok) return null;
  return (await res.json()) as Database & { imported?: boolean };
}
