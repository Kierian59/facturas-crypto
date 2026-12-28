import { clerkClient } from "@clerk/nextjs/server";
import type { UserSubscription } from "@prisma/client";
import { prisma } from "./db";

export const TRIAL_DAYS = 7;
export const PRICE_EUR = 14.99;
const DAY_MS = 86_400_000;

export type AccessLevel = "owner" | "active" | "trialing" | "expired";

export type SubscriptionInfo = {
  access: AccessLevel;
  status: string;
  daysLeft: number;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasStripeCustomer: boolean;
  stripeConfigured: boolean;
};

function list(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID);
}

export function isOwnerId(userId: string): boolean {
  return list("OWNER_USER_IDS").includes(userId);
}

async function isOwner(userId: string): Promise<boolean> {
  if (isOwnerId(userId)) return true;
  const emails = list("OWNER_EMAILS").map((e) => e.toLowerCase());
  if (emails.length === 0) return false;
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    return user.emailAddresses.some(
      (e) => emails.includes(e.emailAddress.toLowerCase()),
    );
  } catch (err) {
    console.error("owner lookup", err instanceof Error ? err.message : err);
    return false;
  }
}

/** Renvoie l'abonnement de l'utilisateur ; le crée (essai de 7 jours) s'il n'existe pas encore. */
export async function getOrCreateSubscription(userId: string): Promise<UserSubscription> {
  const existing = await prisma.userSubscription.findUnique({ where: { userId } });
  if (existing) return existing;
  const now = new Date();
  try {
    return await prisma.userSubscription.create({
      data: {
        userId,
        trialStartedAt: now,
        trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * DAY_MS),
        status: "trialing",
      },
    });
  } catch {
    // Création concurrente (deux requêtes en même temps) : on relit.
    const row = await prisma.userSubscription.findUnique({ where: { userId } });
    if (row) return row;
    throw new Error("subscription create failed");
  }
}

export function computeAccess(sub: UserSubscription, now = new Date()): { access: AccessLevel; daysLeft: number } {
  const periodOk = !sub.currentPeriodEnd || sub.currentPeriodEnd.getTime() > now.getTime() - DAY_MS;
  if (sub.stripeSubscriptionId && (sub.status === "active" || sub.status === "trialing") && periodOk) {
    const end = sub.currentPeriodEnd?.getTime();
    return { access: "active", daysLeft: end ? Math.max(0, Math.ceil((end - now.getTime()) / DAY_MS)) : 0 };
  }
  if (sub.stripeSubscriptionId && sub.status === "canceled" && sub.currentPeriodEnd && sub.currentPeriodEnd.getTime() > now.getTime()) {
    return { access: "active", daysLeft: Math.max(0, Math.ceil((sub.currentPeriodEnd.getTime() - now.getTime()) / DAY_MS)) };
  }
  const trialLeft = sub.trialEndsAt.getTime() - now.getTime();
  if (trialLeft > 0) return { access: "trialing", daysLeft: Math.ceil(trialLeft / DAY_MS) };
  return { access: "expired", daysLeft: 0 };
}

export async function getSubscriptionInfo(userId: string): Promise<SubscriptionInfo> {
  const owner = await isOwner(userId);
  let sub: UserSubscription | null = null;
  try {
    sub = await getOrCreateSubscription(userId);
  } catch (err) {
    console.error("subscription", err instanceof Error ? err.message : err);
  }
  if (!sub) {
    // Base indisponible ou migration pas encore appliquée : ne pas bloquer l'utilisateur.
    return {
      access: owner ? "owner" : "trialing",
      status: "unknown",
      daysLeft: TRIAL_DAYS,
      trialEndsAt: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      hasStripeCustomer: false,
      stripeConfigured: stripeConfigured(),
    };
  }
  const { access, daysLeft } = computeAccess(sub);
  return {
    access: owner ? "owner" : access,
    status: sub.status,
    daysLeft,
    trialEndsAt: sub.trialEndsAt.toISOString(),
    currentPeriodEnd: sub.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    hasStripeCustomer: Boolean(sub.stripeCustomerId),
    stripeConfigured: stripeConfigured(),
  };
}

/** true si l'utilisateur peut écrire / exporter (propriétaire, abonné ou essai en cours). */
export async function hasWriteAccess(userId: string): Promise<boolean> {
  const info = await getSubscriptionInfo(userId);
  return info.access !== "expired";
}

export const PAYWALL_RESPONSE = { error: "subscription_required" } as const;
