import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { getOrCreateSubscription } from "@/lib/subscription";
import { getStripe, subscriptionIdFromInvoice, syncStripeSubscription } from "@/lib/stripe";

export const runtime = "nodejs";

/** Webhook Stripe (public dans le middleware Clerk) : synchronise UserSubscription. */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: "stripe_not_configured" }, { status: 503 });

  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "missing_signature" }, { status: 400 });

  const payload = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (err) {
    console.error("stripe webhook signature", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const userId = session.client_reference_id || session.metadata?.userId || null;
        const subId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
        const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
        if (userId && customerId) {
          await getOrCreateSubscription(userId);
          await prisma.userSubscription.update({ where: { userId }, data: { stripeCustomerId: customerId } });
        }
        if (subId) {
          const sub = await stripe.subscriptions.retrieve(subId);
          await syncStripeSubscription(sub, userId);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await syncStripeSubscription(event.data.object);
        break;
      }
      case "invoice.payment_failed": {
        const subId = subscriptionIdFromInvoice(event.data.object);
        if (subId) {
          const sub = await stripe.subscriptions.retrieve(subId);
          await syncStripeSubscription(sub);
          await prisma.userSubscription.updateMany({
            where: { stripeSubscriptionId: subId, status: { not: "canceled" } },
            data: { status: sub.status === "active" ? "past_due" : undefined },
          });
        }
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error("stripe webhook handler", event.type, err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "handler_error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
