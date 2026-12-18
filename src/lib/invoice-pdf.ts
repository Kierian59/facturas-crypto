import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import type { Client, Invoice, Settings } from "./types";
import { formatDate, formatEur, formatNum, invoiceBase, irpfAmount, invoiceTotal } from "./format";
import { clientCountryEs } from "./countries";
import { aeatCotejoUrl } from "./aeat";

/**
 * Genera la factura en PDF (A4) reproduciendo la maqueta de <InvoicePaper /> tal como la imprime
 * el navegador (márgenes @page de 12 mm, relleno de 40 px). Coordenadas internas en px CSS,
 * convertidas a puntos PDF (1 px = 0,75 pt). Medidas calibradas sobre la impresión de Chrome.
 */

const PX = 0.75;
const PAGE_W = 595.28;
const PAGE_H = 841.89;
/** Desplazamiento del área imprimible (margen @page de 12 mm ≈ 45,35 px). */
const MARGIN_PX = 45.354;
const LEFT = 40;
const RIGHT = 664;
const BOTTOM_LIMIT = 1070;

const BLACK = rgb(0, 0, 0);

function X(px: number) {
  return (MARGIN_PX + px) * PX;
}
function Y(px: number) {
  return PAGE_H - (MARGIN_PX + px) * PX;
}

/** Caracteres fuera de WinAnsi que aparecen a veces (copiados de otros documentos). */
const CHAR_MAP: Record<string, string> = {
  "\u202f": "\u00a0",
  "\u2009": " ",
  "\u200b": "",
  "\u2011": "-",
  "\u2212": "−",
  "\t": "    ",
};

function sanitize(text: string, font: PDFFont): string {
  let out = "";
  for (const ch of text.normalize("NFC")) {
    const mapped = CHAR_MAP[ch] ?? ch;
    for (const c of mapped) {
      if (c === "\n") {
        out += c;
        continue;
      }
      try {
        font.encodeText(c);
        out += c;
      } catch {
        out += "?";
      }
    }
  }
  return out;
}

type Style = { size: number; bold?: boolean; tracking?: number };

class Painter {
  page!: PDFPage;
  pages = 0;
  constructor(
    readonly doc: PDFDocument,
    readonly regular: PDFFont,
    readonly bold: PDFFont,
  ) {
    this.newPage();
  }
  newPage() {
    this.page = this.doc.addPage([PAGE_W, PAGE_H]);
    this.pages++;
  }
  font(s: Style) {
    return s.bold ? this.bold : this.regular;
  }
  width(text: string, s: Style) {
    const f = this.font(s);
    const t = sanitize(text, f);
    const base = f.widthOfTextAtSize(t, s.size * PX);
    const extra = s.tracking ? s.tracking * s.size * PX * Math.max(0, [...t].length - 1) : 0;
    return (base + extra) / PX;
  }
  /** baseline en px desde arriba del área imprimible. */
  text(text: string, x: number, baseline: number, s: Style, align: "left" | "right" | "center" = "left") {
    const f = this.font(s);
    const t = sanitize(text, f);
    let px = x;
    const w = this.width(t, s);
    if (align === "right") px = x - w;
    if (align === "center") px = x - w / 2;
    if (s.tracking) {
      // letter-spacing : dessin caractère par caractère.
      let cx = px;
      for (const ch of t) {
        this.page.drawText(ch, { x: X(cx), y: Y(baseline), size: s.size * PX, font: f, color: BLACK });
        cx += f.widthOfTextAtSize(ch, s.size * PX) / PX + s.tracking * s.size;
      }
      return;
    }
    this.page.drawText(t, { x: X(px), y: Y(baseline), size: s.size * PX, font: f, color: BLACK });
  }
  hline(x1: number, x2: number, y: number, thickness = 1) {
    this.page.drawLine({
      start: { x: X(x1), y: Y(y + thickness / 2) },
      end: { x: X(x2), y: Y(y + thickness / 2) },
      thickness: thickness * PX,
      color: BLACK,
    });
  }
  rect(x: number, y: number, w: number, h: number) {
    this.page.drawRectangle({
      x: X(x),
      y: Y(y + h),
      width: w * PX,
      height: h * PX,
      borderColor: BLACK,
      borderWidth: 1 * PX,
    });
  }
  fill(x: number, y: number, w: number, h: number) {
    this.page.drawRectangle({ x: X(x), y: Y(y + h), width: w * PX, height: h * PX, color: BLACK });
  }
}

/** Corta un texto en líneas que caben en maxWidth (px), respetando los saltos de línea. */
function wrap(p: Painter, text: string, s: Style, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    const words = para.split(/ +/).filter((w, i, arr) => w !== "" || arr.length === 1);
    let line = "";
    for (let word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (p.width(candidate, s) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) out.push(line);
      // Palabra más larga que la línea (p. ej. un hash) : corte carácter a carácter.
      while (p.width(word, s) > maxWidth && word.length > 1) {
        let k = word.length - 1;
        while (k > 1 && p.width(word.slice(0, k), s) > maxWidth) k--;
        out.push(word.slice(0, k));
        word = word.slice(k);
      }
      line = word;
    }
    out.push(line);
  }
  return out.length ? out : [""];
}

export function invoicePdfFilename(invoice: Invoice): string {
  const base = (invoice.number ?? "borrador").replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "");
  return `${base || "factura"}.pdf`;
}

export async function buildInvoicePdf(
  invoice: Invoice,
  client: Client | undefined,
  settings: Settings,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  doc.setTitle(invoice.number ? `Factura ${invoice.number}` : "Factura (borrador)");
  doc.setCreator("Facturas Crypto");
  const p = new Painter(doc, regular, bold);

  const base = invoiceBase(invoice.items);
  const irpf = irpfAmount(base, invoice.irpfRate);
  const total = invoiceTotal(base, invoice.irpfRate);
  const number = invoice.number ?? "BORRADOR";
  const cityLine = [settings.cp, settings.ciudad].filter(Boolean).join(" ");
  const issuerAddress = [settings.direccion || "Dirección pendiente", cityLine].filter(Boolean).join(", ");
  const clientCountry = clientCountryEs(client);
  const serviceDate = invoice.serviceDate || invoice.issueDate;
  const asset = (invoice.payment?.asset || settings.defaultAsset || "").trim() || "USDT";
  const cotejo =
    invoice.number && invoice.status !== "brouillon"
      ? aeatCotejoUrl({ nif: settings.nif, numserie: invoice.number, issueDate: invoice.issueDate, total })
      : null;

  const S12: Style = { size: 12 };
  const B12: Style = { size: 12, bold: true };
  const S10: Style = { size: 10 };

  // ---------- Cabecera ----------
  p.text("FACTURA", (LEFT + RIGHT) / 2, 63, { size: 28, bold: true, tracking: 0.025 }, "center");
  const M11: Style = { size: 11 };
  p.text(number, RIGHT, 51, M11, "right");
  p.text(`Fecha de emisión: ${formatDate(invoice.issueDate)}`, RIGHT, 66.4, M11, "right");
  p.text(`Fecha de prestación: ${formatDate(serviceDate)}`, RIGHT, 81.8, M11, "right");

  // ---------- Emisor / Cliente ----------
  const issuerLines = [settings.nif ? `NIF: ${settings.nif}` : null, issuerAddress, "España"].filter(
    (l): l is string => Boolean(l),
  );
  const clientLines = [
    client?.address || null,
    clientCountry || null,
    client?.companyRegNo?.trim() ? `Company Registration No.: ${client.companyRegNo.trim()}` : null,
    client?.taxId ? `Tax Identification No.: ${client.taxId}` : null,
  ].filter((l): l is string => Boolean(l));

  const COL_W = 352 - 53 - 12;
  const COL2_W = RIGHT - 365 - 12;
  const issuerWrapped = issuerLines.flatMap((l) => wrap(p, l, S12, COL_W));
  const clientWrapped = clientLines.flatMap((l) => wrap(p, l, S12, COL2_W));
  const issuerName = wrap(p, settings.nombre || "Emisor", B12, COL_W);
  const clientName = wrap(p, client?.brand ?? "—", B12, COL2_W);
  // alturas: etiqueta (16,5) + mt-2 (8) + nombre + líneas (19 por línea)
  const blockH = (names: string[], lines: string[]) => 12 + 8 + names.length * 16.5 + 2 + lines.length * 19;
  const boxTop = 132.5;
  const boxH = Math.max(146, 9 + Math.max(blockH(issuerName, issuerWrapped), blockH(clientName, clientWrapped)) + 9 - 3);
  p.rect(LEFT, boxTop, RIGHT - LEFT, boxH);
  p.fill(352, boxTop + 0.5, 1, boxH - 1);

  const drawParty = (x: number, label: string, names: string[], lines: string[]) => {
    let b = 157;
    p.text(label, x, b, B12);
    b += 25;
    for (const n of names) {
      p.text(n, x, b, B12);
      b += 16.5;
    }
    b += 2.5;
    for (const l of lines) {
      p.text(l, x, b, S12);
      b += 19;
    }
  };
  drawParty(53, "EMISOR", issuerName, issuerWrapped);
  drawParty(365, "CLIENTE", clientName, clientWrapped);

  // ---------- Tabla ----------
  let y = boxTop + boxH + 40; // mt-10 : haut de la ligne d'en-tête
  const drawTableHead = () => {
    p.text("Descripción del servicio", LEFT, y + 12.5, B12);
    p.text("Importe", RIGHT, y + 12.5, B12, "right");
    p.hline(LEFT, RIGHT, y + 23.5);
    y += 24.5;
  };
  drawTableHead();

  const DESC_W = 536 - 12 - LEFT;
  const ensure = (needed: number, repeatHead: boolean) => {
    if (y + needed <= BOTTOM_LIMIT) return;
    p.newPage();
    y = 40;
    if (repeatHead) drawTableHead();
  };

  for (const it of invoice.items) {
    const lines = wrap(p, it.description || "—", S12, DESC_W);
    const extra = it.quantity !== 1;
    const h = 12 + lines.length * 16.5 + (extra ? 13.75 : 0);
    ensure(h + 4, true);
    let b = y + 12 + 11.5;
    lines.forEach((l, i) => {
      p.text(l, LEFT, b, S12);
      if (i === 0) p.text(formatEur(it.quantity * it.unitPriceEur, "es"), RIGHT, b, S12, "right");
      b += 16.5;
    });
    if (extra) {
      p.text(`${formatNum(it.quantity, "es")} × ${formatEur(it.unitPriceEur, "es")}`, LEFT, b - 16.5 + 14.4, S10);
    }
    y += h;
  }
  p.hline(LEFT, RIGHT, y + 12);
  y += 13;

  // ---------- Totales ----------
  const totalsH = 16 + 2 * 20 + (invoice.irpfRate > 0 ? 20 : 0) + 22;
  ensure(totalsH, false);
  y += 16;
  const row = (k: string, v: string, b?: boolean) => {
    const st = b ? { size: 13, bold: true } : S12;
    p.text(k, LEFT, y + (b ? 14.2 : 13.2), st);
    p.text(v, RIGHT, y + (b ? 14.2 : 13.2), st, "right");
    y += b ? 22 : 20;
  };
  row("Base imponible", formatEur(base, "es"));
  row("IVA", formatEur(0, "es"));
  if (invoice.irpfRate > 0) row(`Retención IRPF (${formatNum(invoice.irpfRate, "es")} %)`, `− ${formatEur(irpf, "es")}`);
  row("TOTAL", formatEur(total, "es"), true);

  // ---------- Menciones legales ----------
  const legal: string[] = [];
  if (client?.horsUE !== false) {
    legal.push(
      "IVA: Operación no sujeta al IVA español conforme al artículo 69.Uno.1º de la Ley 37/1992 del IVA, por tratarse de una prestación de servicios a un empresario o profesional establecido fuera del territorio de aplicación del IVA español.",
    );
  } else {
    legal.push(
      `IVA: cliente establecido en la UE; el tratamiento del IVA no se calcula automáticamente (verificar: autoliquidación / ROI). Importe IVA mostrado: ${formatEur(0, "es")}.`,
    );
  }
  if (invoice.irpfRate === 0) {
    legal.push(
      `Retención IRPF: ${formatEur(0, "es")} — sin retención de IRPF al no estar el pagador establecido en España, sujeto a la correcta condición del pagador.`,
    );
  }
  legal.push(`Forma de pago: Activos digitales (${asset}).`);
  legal.push(
    `Valoración: los ${asset} recibidos se registrarán en euros según su valor de mercado en la fecha y hora de recepción. Valor de referencia de esta factura: ${formatEur(total, "es")}.`,
  );
  if (invoice.notes) legal.push(invoice.notes);

  const LH10 = 16.25; // 10px × 1.625 (leading-relaxed)
  y += 32; // mt-8
  legal.forEach((para, idx) => {
    if (idx > 0) y += 8; // space-y-2
    const lines = wrap(p, para, S10, RIGHT - LEFT);
    for (const l of lines) {
      ensure(LH10, false);
      p.text(l, LEFT, y + 11.4, S10);
      y += LH10;
    }
  });

  // ---------- QR de cotejo AEAT ----------
  if (cotejo) {
    const qrTop = y + 32;
    if (qrTop + 76 > BOTTOM_LIMIT) {
      p.newPage();
      y = 40;
    } else {
      y = qrTop;
    }
    const qr = QRCode.create(cotejo, { errorCorrectionLevel: "M" });
    const n = qr.modules.size;
    const inner = 70; // 76 − 2×(bordure 1 + padding 2)
    const cell = inner / n;
    p.rect(LEFT, y, 76, 76);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.modules.get(r, c)) {
          p.fill(LEFT + 3 + c * cell, y + 3 + r * cell, cell + 0.05, cell + 0.05);
        }
      }
    }
    p.text("Cotejar en la AEAT", LEFT + 76 + 8, y + 73, { size: 8 });
  }

  return doc.save();
}

/** Genera el PDF y lanza la descarga en el navegador. */
export async function downloadInvoicePdf(
  invoice: Invoice,
  client: Client | undefined,
  settings: Settings,
): Promise<void> {
  const bytes = await buildInvoicePdf(invoice, client, settings);
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = invoicePdfFilename(invoice);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
