"use client";

import { useState } from "react";
import { useStore, useT } from "@/lib/store";
import type { Invoice } from "@/lib/types";

/**
 * Bouton « Descargar PDF » : génère la factura en PDF (même maquette que InvoicePaper) et la
 * télécharge directement, sans passer par la boîte d'impression.
 */
export function DownloadInvoiceButton({
  invoice,
  variant = "compact",
  className = "",
}: {
  invoice: Invoice;
  /** compact : petit bouton à côté d'une ligne de liste ; full : bouton de la page facture. */
  variant?: "compact" | "full";
  className?: string;
}) {
  const { clients, settings } = useStore();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function onClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      const { downloadInvoicePdf } = await import("@/lib/invoice-pdf");
      const client = clients.find((c) => c.id === invoice.clientId);
      await downloadInvoicePdf(invoice, client, settings);
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const label = busy ? t.facturas.downloading : error ? t.facturas.downloadError : t.facturas.downloadPdf;
  const styles =
    variant === "compact"
      ? "rounded-xl border border-line bg-paper-2 px-2.5 py-1.5 text-xs text-ink-soft hover:bg-olive-mist hover:text-ink"
      : "rounded-xl bg-olive px-4 py-2.5 text-sm text-[#f6f3ec] hover:bg-olive/90";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      title={invoice.number ? t.facturas.downloadPdf + " · " + invoice.number + ".pdf" : t.facturas.downloadPdf}
      aria-label={invoice.number ? t.facturas.downloadPdf + " " + invoice.number : t.facturas.downloadPdf}
      className={"inline-flex shrink-0 items-center justify-center gap-1.5 font-medium disabled:opacity-60 " + styles + " " + className}
    >
      <DownloadIcon spinning={busy} />
      <span className={variant === "compact" ? "hidden sm:inline" : ""}>{label}</span>
      {variant === "compact" ? <span className="sm:hidden">{busy ? "…" : "PDF"}</span> : null}
    </button>
  );
}

function DownloadIcon({ spinning }: { spinning: boolean }) {
  if (spinning) {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="animate-spin">
        <path d="M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}
