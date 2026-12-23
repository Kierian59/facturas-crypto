import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { appOrigin, getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

/** Ouvre le portail client Stripe (gérer / annuler l'abonnement, factures). */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "stripe_not_configured" }, { status: 503 });

  try {
    const sub = await prisma.userSubscription.findUnique({ where: { userId } });
    if (!sub?.stripeCustomerId) return NextResponse.json({ error: "no_customer" }, { status: 404 });
    const session = await stripe.billingPortal.sessions.create({
      customer: sub.stripeCustomerId,
      return_url: appOrigin(req) + "/billing",
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("POST /api/stripe/portal", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "stripe_error" }, { status: 502 });
  }
}
