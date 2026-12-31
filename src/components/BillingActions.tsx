"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui";
import { useStore } from "@/lib/store";
import { billingCopy } from "@/lib/billing-i18n";

async function openStripe(path: "/api/stripe/checkout" | "/api/stripe/portal"): Promise<{ url?: string; error?: string }> {
  try {
    const res = await fetch(path, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !data.url) return { error: data.error || "error" };
    return { url: data.url };
  } catch {
    return { error: "error" };
  }
}

export function SubscribeButton({ className = "", label }: { className?: string; label?: string }) {
  const { settings, subscription } = useStore();
  const b = billingCopy(settings.locale);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function go() {
    setBusy(true);
    setMsg("");
    const r = await openStripe("/api/stripe/checkout");
    if (r.url) {
      window.location.href = r.url;
      return;
    }
    setMsg(r.error === "stripe_not_configured" ? b.notConfigured : b.error);
    setBusy(false);
  }
  return (
    <div className={className}>
      <Button type="button" onClick={() => void go()} disabled={busy || subscription?.stripeConfigured === false}>
        {busy ? b.redirecting : label ?? b.subscribe}
      </Button>
      {subscription?.stripeConfigured === false ? <p className="mt-2 text-xs text-muted">{b.notConfigured}</p> : null}
      {msg ? <p className="mt-2 text-xs text-danger">{msg}</p> : null}
    </div>
  );
}

export function PortalButton({ className = "" }: { className?: string }) {
  const { settings } = useStore();
  const b = billingCopy(settings.locale);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function go() {
    setBusy(true);
    setMsg("");
    const r = await openStripe("/api/stripe/portal");
    if (r.url) {
      window.location.href = r.url;
      return;
    }
    setMsg(r.error === "stripe_not_configured" ? b.notConfigured : b.error);
    setBusy(false);
  }
  return (
    <div className={className}>
      <Button type="button" variant="secondary" onClick={() => void go()} disabled={busy}>
        {busy ? b.redirecting : b.manage}
      </Button>
      {msg ? <p className="mt-2 text-xs text-danger">{msg}</p> : null}
    </div>
  );
}

export function PaywallCard() {
  const { settings } = useStore();
  const b = billingCopy(settings.locale);
  return (
    <div className="mx-auto max-w-lg paper-card rounded-3xl p-7 text-center">
      <Link
        href="/panel"
        aria-label={settings.locale === "fr" ? "SINFISCA, aller au tableau de bord" : "SINFISCA, ir al panel"}
        className="mx-auto flex w-fit cursor-pointer"
      >
        <span className="stamp mx-auto text-base">S</span>
      </Link>
      <p className="mt-4 text-[11px] uppercase tracking-[0.18em] text-terracotta">{b.readOnly}</p>
      <h1 className="mt-1 font-display text-3xl">{b.expiredTitle}</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">{b.expiredBody}</p>
      <p className="mt-5 font-display text-4xl tabular">{b.price}</p>
      <SubscribeButton className="mt-4" />
      <p className="mt-3 text-xs text-muted">{b.secure}</p>
    </div>
  );
}
