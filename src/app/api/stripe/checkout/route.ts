import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getOrCreateSubscription } from "@/lib/subscription";
import { appOrigin, getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

/** Crée une session Stripe Checkout (abonnement mensuel 14,99 €). */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const stripe = getStripe();
  const price = process.env.STRIPE_PRICE_ID;
  if (!stripe || !price) return NextResponse.json({ error: "stripe_not_configured" }, { status: 503 });

  try {
    const sub = await getOrCreateSubscription(userId);
    let customerId = sub.stripeCustomerId ?? undefined;
    if (!customerId) {
      const user = await currentUser().catch(() => null);
      const email = user?.primaryEmailAddress?.emailAddress;
      const customer = await stripe.customers.create({ email, metadata: { userId } });
      customerId = customer.id;
      await prisma.userSubscription.update({ where: { userId }, data: { stripeCustomerId: customerId } });
    }
    const origin = appOrigin(req);
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      customer: customerId,
      client_reference_id: userId,
      metadata: { userId },
      subscription_data: { metadata: { userId } },
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === "true" },
      customer_update: process.env.STRIPE_AUTOMATIC_TAX === "true" ? { address: "auto" } : undefined,
      allow_promotion_codes: true,
      success_url: origin + "/billing?checkout=success",
      cancel_url: origin + "/billing?checkout=cancel",
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("POST /api/stripe/checkout", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "stripe_error" }, { status: 502 });
  }
}
