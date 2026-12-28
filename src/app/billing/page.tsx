"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { PortalButton, SubscribeButton } from "@/components/BillingActions";
import { useStore } from "@/lib/store";
import { billingCopy } from "@/lib/billing-i18n";

function fmt(iso: string | null | undefined, locale: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(locale === "fr" ? "fr-FR" : "es-ES", { day: "2-digit", month: "long", year: "numeric" });
}

function CheckoutNotice() {
  const { settings, refreshSubscription } = useStore();
  const b = billingCopy(settings.locale);
  const params = useSearchParams();
  const state = params.get("checkout");
  useEffect(() => {
    if (state !== "success") return;
    // El webhook puede tardar unos segundos: se vuelve a leer el estado.
    const t1 = setTimeout(() => void refreshSubscription(), 2500);
    const t2 = setTimeout(() => void refreshSubscription(), 7000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [state, refreshSubscription]);
  if (state === "success") return <p className="mb-4 rounded-xl border border-line bg-olive-mist px-4 py-3 text-sm text-olive">{b.checkoutSuccess}</p>;
  if (state === "cancel") return <p className="mb-4 rounded-xl border border-line bg-paper-2 px-4 py-3 text-sm text-ink-soft">{b.checkoutCancel}</p>;
  return null;
}

export default function BillingPage() {
  const { settings, subscription } = useStore();
  const b = billingCopy(settings.locale);
  const s = subscription;
  const locale = settings.locale;

  return (
    <div className="max-w-2xl">
      <PageTitle kicker={b.kicker} title={b.title} />
      <Suspense fallback={null}>
        <CheckoutNotice />
      </Suspense>

      <section className="paper-card rounded-2xl p-6">
        {!s ? (
          <p className="text-sm text-muted">…</p>
        ) : s.access === "owner" ? (
          <>
            <p className="text-[11px] uppercase tracking-[0.18em] text-olive">{b.ownerBadge}</p>
            <p className="mt-2 text-sm text-ink-soft">{b.ownerBody}</p>
          </>
        ) : s.access === "active" ? (
          <>
            <p className="text-[11px] uppercase tracking-[0.18em] text-olive">{b.activeTitle}</p>
            <p className="mt-2 text-sm text-ink-soft">
              {s.cancelAtPeriodEnd ? b.cancelScheduled(fmt(s.currentPeriodEnd, locale)) : b.activeBody(fmt(s.currentPeriodEnd, locale))}
            </p>
            {s.status === "past_due" ? <p className="mt-2 text-sm text-danger">{b.pastDue}</p> : null}
          </>
        ) : s.access === "trialing" ? (
          <>
            <p className="text-[11px] uppercase tracking-[0.18em] text-terracotta">{b.trialTitle}</p>
            <p className="mt-2 text-sm text-ink-soft">{b.trialBody(s.daysLeft, fmt(s.trialEndsAt, locale))}</p>
          </>
        ) : (
          <>
            <p className="text-[11px] uppercase tracking-[0.18em] text-danger">{b.readOnly}</p>
            <h2 className="mt-1 font-display text-2xl">{b.expiredTitle}</h2>
            <p className="mt-2 text-sm text-ink-soft">{b.expiredBody}</p>
          </>
        )}

        {s && s.access !== "owner" ? (
          <div className="mt-5 flex flex-wrap items-start gap-3">
            {s.access !== "active" ? <SubscribeButton /> : null}
            {s.hasStripeCustomer ? <PortalButton /> : null}
          </div>
        ) : null}
        {s && s.access !== "owner" ? <p className="mt-4 text-xs text-muted">{b.secure}</p> : null}
      </section>

      <p className="mt-5 text-sm">
        <Link href="/panel" className="text-olive underline">
          ← {b.backToApp}
        </Link>
      </p>
    </div>
  );
}
