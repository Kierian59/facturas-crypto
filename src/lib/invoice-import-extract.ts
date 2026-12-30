import { z } from "zod";

const lineSchema = z.object({
  descripcion: z.string().nullable().describe("Descripción de la línea, tal cual."),
  cantidad: z.number().nullable().describe("Cantidad. null si no aparece."),
  precioUnitario: z.number().nullable().describe("Precio unitario sin IVA. null si no aparece."),
  importe: z.number().nullable().describe("Importe de la línea sin IVA (cantidad × precio). null si no aparece."),
});

export const invoiceImportSchema = z.object({
  numeroFactura: z.string().nullable().describe("Número de factura tal cual aparece (Invoice number / Nº factura). null si no aparece."),
  fechaEmision: z.string().nullable().describe(
    "Fecha de emisión (Invoice date / Date of issue), en YYYY-MM-DD. Formatos UE día/mes; EE. UU. mes/día solo si el emisor es de EE. UU. o el día > 12. null si no aparece.",
  ),
  fechaPrestacion: z.string().nullable().describe("Fecha o inicio del periodo de prestación del servicio, YYYY-MM-DD. null si no aparece."),
  fechaVencimiento: z.string().nullable().describe("Fecha de vencimiento (Due date), YYYY-MM-DD. null si no aparece."),
  fechaCobro: z.string().nullable().describe(
    "Fecha de pago/cobro SOLO si el documento indica que la factura está pagada y da la fecha (Paid on, Payment date, Fecha de cobro). null en otro caso.",
  ),
  clienteNombre: z.string().nullable().describe("Nombre o razón social del CLIENTE (bloque 'Bill to' / 'Cliente' / destinatario), no del emisor. null si no aparece."),
  clienteNif: z.string().nullable().describe("NIF/CIF/VAT/Tax ID del CLIENTE, tal cual. No el del emisor. null si no aparece."),
  clientePais: z.string().nullable().describe("País del CLIENTE en ISO 3166-1 alfa-2 según su dirección o VAT (United States → US, España → ES). null si no aparece."),
  clienteDireccion: z.string().nullable().describe("Dirección postal del CLIENTE en una línea. null si no aparece."),
  lineas: z.array(lineSchema).nullable().describe("Líneas de detalle de la factura. null o [] si no hay."),
  descripcion: z.string().nullable().describe("Descripción general del servicio si no hay líneas claras (máx. 200 caracteres). null si no aparece."),
  baseImponible: z.number().nullable().describe("Base imponible sin IVA (Subtotal / Net amount). Número con punto decimal. null si no aparece."),
  tipoIva: z.number().nullable().describe("Tipo de IVA/VAT en % (21, 10, 4, 0). 0 si no hay IVA. null si no se puede saber."),
  cuotaIva: z.number().nullable().describe("Importe de IVA/VAT. 0 si la factura no lleva IVA. null si no se puede saber."),
  tipoIrpf: z.number().nullable().describe("Tipo de retención IRPF en % (p. ej. 15, 7). null si no hay retención."),
  cuotaIrpf: z.number().nullable().describe("Importe de la retención IRPF (positivo). null si no hay retención."),
  total: z.number().nullable().describe("Total a pagar de la factura (Total / Amount due). null si no aparece."),
  moneda: z.string().nullable().describe("Moneda ISO 4217 de los importes ('€' → EUR, '$'/'US$' → USD, '£' → GBP). null si no aparece."),
});
export type ExtractedInvoice = z.infer<typeof invoiceImportSchema>;

export const INVOICE_IMPORT_SYSTEM =
  "Extraes datos de una factura EMITIDA por el usuario (autónomo) a su cliente. El usuario es el emisor (vendedor); el cliente es el destinatario (bloque 'Bill to', 'Cliente', 'Facturar a'). " +
  "Devuelve SOLO lo que está escrito en el documento. Nunca inventes ni calcules un dato que no aparezca: si un campo no aparece claramente, devuelve null. " +
  "Importes como números con punto decimal ('1.234,50' → 1234.5, '1,234.50' → 1234.5). Fechas en YYYY-MM-DD. " +
  "La factura puede estar en español, inglés, francés u otro idioma. 'Invoice number' = número, 'Date of issue' = fecha de emisión, 'Subtotal' = base imponible, 'VAT'/'Tax'/'IVA' = IVA, 'IRPF'/'Retención'/'Withholding' = retención, 'Total'/'Amount due' = total.";

export type InvoiceImportLine = { descripcion: string; cantidad: number; precioUnitario: number };

export type InvoiceImportFields = {
  numeroFactura: string | null;
  fechaEmision: string | null;
  fechaPrestacion: string | null;
  fechaVencimiento: string | null;
  fechaCobro: string | null;
  clienteNombre: string | null;
  clienteNif: string | null;
  clientePais: string | null;
  clienteDireccion: string | null;
  lineas: InvoiceImportLine[];
  descripcion: string | null;
  baseImponible: number | null;
  tipoIva: number | null;
  cuotaIva: number | null;
  tipoIrpf: number | null;
  cuotaIrpf: number | null;
  total: number | null;
  moneda: string | null;
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function date(v: string | null): string | null {
  if (!v) return null;
  const s = v.trim();
  if (!ISO_DATE.test(s)) return null;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Normaliza y comprueba la coherencia. No completa importes ausentes salvo deducciones evidentes a partir de datos presentes. */
export function cleanInvoiceImport(x: ExtractedInvoice): { fields: InvoiceImportFields; warnings: string[] } {
  const warnings: string[] = [];
  const str = (v: string | null | undefined, max = 200) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  const num = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? round2(v) : null);
  const pct = (v: number | null | undefined) => {
    const n = num(v);
    return n != null && n >= 0 && n <= 100 ? n : null;
  };

  const paisRaw = str(x.clientePais, 2);
  let pais = paisRaw && /^[A-Za-z]{2}$/.test(paisRaw) ? paisRaw.toUpperCase() : null;
  if (pais === "UK") pais = "GB";

  const lineas: InvoiceImportLine[] = [];
  for (const l of Array.isArray(x.lineas) ? x.lineas : []) {
    const descripcion = str(l?.descripcion, 500) ?? "";
    const cantidad = typeof l?.cantidad === "number" && Number.isFinite(l.cantidad) && l.cantidad > 0 ? l.cantidad : null;
    let precio = num(l?.precioUnitario);
    const importe = num(l?.importe);
    if (precio == null && importe != null) precio = round2(importe / (cantidad ?? 1));
    if (!descripcion && precio == null) continue;
    lineas.push({ descripcion, cantidad: cantidad ?? 1, precioUnitario: precio ?? 0 });
  }

  let base = num(x.baseImponible);
  const tipoIva = pct(x.tipoIva);
  let cuotaIva = num(x.cuotaIva);
  let tipoIrpf = pct(x.tipoIrpf);
  let cuotaIrpf = num(x.cuotaIrpf);
  if (cuotaIrpf != null) cuotaIrpf = Math.abs(cuotaIrpf);
  const total = num(x.total);
  const moneda = str(x.moneda, 3)?.toUpperCase() ?? null;

  if (base == null && lineas.length) {
    const s = round2(lineas.reduce((a, l) => a + l.cantidad * l.precioUnitario, 0));
    if (s > 0) base = s;
  }
  if (base == null && total != null) {
    // total = base + IVA − IRPF ⇒ base = total − IVA + IRPF (solo si el IVA es conocido o nulo)
    if (cuotaIva != null || tipoIva === 0) base = round2(total - (cuotaIva ?? 0) + (cuotaIrpf ?? 0));
  }
  if (cuotaIva == null && base != null && tipoIva != null) cuotaIva = round2(base * (tipoIva / 100));
  if (cuotaIrpf == null && base != null && tipoIrpf != null) cuotaIrpf = round2(base * (tipoIrpf / 100));
  if (tipoIrpf == null && base != null && base > 0 && cuotaIrpf != null) tipoIrpf = round2((cuotaIrpf / base) * 100);

  if (base != null && total != null) {
    const expected = round2(base + (cuotaIva ?? 0) - (cuotaIrpf ?? 0));
    if (Math.abs(expected - total) > Math.max(0.05, Math.abs(total) * 0.01)) warnings.push("amounts");
  }
  if (lineas.length && base != null) {
    const s = round2(lineas.reduce((a, l) => a + l.cantidad * l.precioUnitario, 0));
    if (Math.abs(s - base) > Math.max(0.05, Math.abs(base) * 0.01)) warnings.push("lines");
  }
  if (moneda && moneda !== "EUR") warnings.push("currency");
  if (!str(x.numeroFactura)) warnings.push("nonumber");

  return {
    fields: {
      numeroFactura: str(x.numeroFactura, 60),
      fechaEmision: date(x.fechaEmision),
      fechaPrestacion: date(x.fechaPrestacion),
      fechaVencimiento: date(x.fechaVencimiento),
      fechaCobro: date(x.fechaCobro),
      clienteNombre: str(x.clienteNombre, 200),
      clienteNif: str(x.clienteNif, 40),
      clientePais: pais,
      clienteDireccion: str(x.clienteDireccion, 300),
      lineas,
      descripcion: str(x.descripcion, 500),
      baseImponible: base,
      tipoIva,
      cuotaIva,
      tipoIrpf,
      cuotaIrpf,
      total,
      moneda,
    },
    warnings,
  };
}
