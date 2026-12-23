import Stripe from "stripe";
import { prisma } from "./db";
import { getOrCreateSubscription } from "./subscription";

let client: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!client) client = new Stripe(key);
  return client;
}

export function appOrigin(req: Request): string {
  const env = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL;
  if (env) return env.replace(/\/$/, "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  if (host) return proto + "://" + host;
  return new URL(req.url).origin;
}

function mapStatus(s: Stripe.Subscription.Status): string {
  switch (s) {
    case "active":
      return "active";
    case "trialing":
      return "active"; // essai côté Stripe : accès complet
    case "past_due":
      return "past_due";
    case "canceled":
    case "unpaid":
    case "incomplete_expired":
      return "canceled";
    default:
      return "trialing"; // incomplete : paiement pas encore confirmé, l'essai continue
  }
}

function periodEnd(sub: Stripe.Subscription): Date | null {
  const ends = (sub.items?.data ?? [])
    .map((it) => (it as unknown as { current_period_end?: number }).current_period_end)
    .filter((n): n is number => typeof n === "number");
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  if (typeof legacy === "number") ends.push(legacy);
  if (ends.length === 0) return null;
  return new Date(Math.max(...ends) * 1000);
}

function idOf(v: string | { id: string } | null | undefined): string | null {
  if (!v) return null;
  return typeof v === "string" ? v : v.id;
}

/** Retrouve le userId Clerk lié à un abonnement Stripe. */
async function resolveUserId(sub: Stripe.Subscription): Promise<string | null> {
  const meta = sub.metadata?.userId;
  if (meta) return meta;
  const bySub = await prisma.userSubscription.findFirst({ where: { stripeSubscriptionId: sub.id } });
  if (bySub) return bySub.userId;
  const customerId = idOf(sub.customer);
  if (customerId) {
    const byCustomer = await prisma.userSubscription.findFirst({ where: { stripeCustomerId: customerId } });
    if (byCustomer) return byCustomer.userId;
  }
  return null;
}

/** Met à jour UserSubscription à partir d'un abonnement Stripe. */
export async function syncStripeSubscription(sub: Stripe.Subscription, userIdHint?: string | null): Promise<void> {
  const userId = userIdHint || (await resolveUserId(sub));
  if (!userId) {
    console.warn("stripe webhook: no userId for subscription", sub.id);
    return;
  }
  await getOrCreateSubscription(userId);
  const status = mapStatus(sub.status);
  await prisma.userSubscription.update({
    where: { userId },
    data: {
      status,
      stripeCustomerId: idOf(sub.customer) ?? undefined,
      stripeSubscriptionId: sub.id,
      currentPeriodEnd: periodEnd(sub),
      cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
    },
  });
}

export function subscriptionIdFromInvoice(inv: Stripe.Invoice): string | null {
  const parent = inv.parent;
  const s = parent?.subscription_details?.subscription;
  return idOf(s ?? null);
}
