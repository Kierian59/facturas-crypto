import { z } from "zod";
import type { Expense, Settings } from "./types";

/** Datos literales del documento para comprobar si permite deducir IVA. Separados de los importes de la app, que pueden inferirse. */
export const expenseDocSchema = z.object({
  tipoDocumento: z.enum(["factura_completa", "factura_simplificada", "otro"]).nullable().describe(
    "factura_completa = factura ordinaria/completa (Factura, Invoice) con datos del emisor y del destinatario. factura_simplificada = factura simplificada, ticket, tique, recibo de compra o receipt que no identifica necesariamente al cliente. otro = proforma, presupuesto, extracto bancario u otro documento que no es una factura. null si no se puede saber.",
  ),
  receptorNombre: z.string().nullable().describe("Nombre o razón social del CLIENTE / destinatario (Bill to, Cliente, Facturar a). Nunca el del vendedor. null si no aparece."),
  receptorNif: z.string().nullable().describe("NIF, NIE, CIF o VAT del CLIENTE / destinatario, tal cual. Nunca el del vendedor. null si no aparece."),
  baseImponible: z.number().nullable().describe("Base imponible total SOLO si está escrita en el documento, en la moneda del documento. null si no está escrita. No la calcules."),
  tipoIva: z.number().nullable().describe("Tipo de IVA en % SOLO si está escrito en el documento (español o extranjero). Si hay varios tipos, null. null si no está escrito."),
  cuotaIva: z.number().nullable().describe("Importe total de IVA SOLO si está escrito por separado en el documento, en la moneda del documento. 0 solo si el documento escribe expresamente un IVA de 0. null si no está escrito."),
  ivaDesglosado: z.boolean().nullable().describe(
    "true si el documento muestra por separado y de forma expresa la base imponible, el tipo de IVA y el importe del IVA (para cada tipo si hay varios). false si solo aparece el total o falta alguno de esos datos. null si no se puede saber.",
  ),
  ivaEspanol: z.boolean().nullable().describe(
    "true si el documento cobra IVA español (importe mayor que 0). false si no cobra IVA, indica inversión del sujeto pasivo o cobra un impuesto extranjero (US sales tax, VAT del Reino Unido, TVA francesa, etc.). null si no se puede saber.",
  ),
  motivoSinIva: z.enum(["exenta", "inversion_sujeto_pasivo", "no_sujeta"]).nullable().describe(
    "Motivo expreso por el que la factura no lleva IVA: exenta, inversión del sujeto pasivo / reverse charge, no sujeta. null si no se indica.",
  ),
});
export type ExtractedExpenseDoc = z.infer<typeof expenseDocSchema>;

export type ExpenseDocCheck = {
  fileId?: string;
  tipoDocumento: "factura_completa" | "factura_simplificada" | "otro" | null;
  proveedor: string | null;
  nifProveedor: string | null;
  paisProveedor: string | null;
  receptorNombre: string | null;
  receptorNif: string | null;
  numeroFactura: string | null;
  fecha: string | null;
  baseImponible: number | null;
  tipoIva: number | null;
  cuotaIva: number | null;
  ivaDesglosado: boolean | null;
  ivaEspanol: boolean | null;
  motivoSinIva: "exenta" | "inversion_sujeto_pasivo" | "no_sujeta" | null;
  moneda: string | null;
};

const s = (v: unknown, max = 200): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const n = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 100) / 100 : null);
const b = (v: unknown): boolean | null => (typeof v === "boolean" ? v : null);
function oneOf<T extends string>(v: unknown, values: readonly T[]): T | null {
  return typeof v === "string" && (values as readonly string[]).includes(v) ? (v as T) : null;
}

export function normalizeDocCheck(raw: unknown): ExpenseDocCheck | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const x = raw as Record<string, unknown>;
  let pais = s(x.paisProveedor, 10)?.toUpperCase() ?? null;
  if (pais === "UK") pais = "GB";
  if (pais && !/^[A-Z]{2}$/.test(pais)) pais = null;
  const fecha = s(x.fecha, 10);
  const fileId = s(x.fileId, 100);
  return {
    ...(fileId ? { fileId } : {}),
    tipoDocumento: oneOf(x.tipoDocumento, ["factura_completa", "factura_simplificada", "otro"] as const),
    proveedor: s(x.proveedor, 200),
    nifProveedor: s(x.nifProveedor, 40),
    paisProveedor: pais,
    receptorNombre: s(x.receptorNombre, 200),
    receptorNif: s(x.receptorNif, 40),
    numeroFactura: s(x.numeroFactura, 80),
    fecha: fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(Date.parse(fecha)) ? fecha : null,
    baseImponible: n(x.baseImponible),
    tipoIva: n(x.tipoIva),
    cuotaIva: n(x.cuotaIva),
    ivaDesglosado: b(x.ivaDesglosado),
    ivaEspanol: b(x.ivaEspanol),
    motivoSinIva: oneOf(x.motivoSinIva, ["exenta", "inversion_sujeto_pasivo", "no_sujeta"] as const),
    moneda: s(x.moneda, 3)?.toUpperCase() ?? null,
  };
}

export function buildDocCheck(x: {
  documento?: ExtractedExpenseDoc | null;
  proveedor: string | null;
  nifProveedor: string | null;
  paisProveedor: string | null;
  numeroFactura: string | null;
  fecha: string | null;
  moneda: string | null;
}): ExpenseDocCheck | null {
  if (!x.documento) return null;
  return normalizeDocCheck({
    ...x.documento,
    proveedor: x.proveedor,
    nifProveedor: x.nifProveedor,
    paisProveedor: x.paisProveedor,
    numeroFactura: x.numeroFactura,
    fecha: x.fecha,
    moneda: x.moneda,
  });
}

/** NIF comparable : sans espaces, points ni tirets ; le préfixe ES d'un NIF-IVA est ignoré. */
export function normalizeNif(v: string | null | undefined): string {
  const id = (v ?? "").toUpperCase().replace(/^(?:NIF|CIF|NIE|VAT)\s*[:.]\s*/, "").replace(/[^A-Z0-9]/g, "");
  if (/^ES[A-Z0-9]{8}[A-Z0-9]$/.test(id) && /\d/.test(id.slice(2))) return id.slice(2);
  return id;
}

const LEGAL = new Set(["sl", "slu", "sa", "sau", "sc", "cb", "scp", "slp", "sll", "ltd", "llc", "inc", "sarl", "sas", "eurl", "gmbh", "bv", "d", "dna"]);
function nameTokens(v: string): string[] {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bs\.\s*l\.\s*u?\.?|\bs\.\s*a\.\s*u?\.?/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => w && !LEGAL.has(w) && !["de", "del", "la", "y"].includes(w));
}

export function namesMatch(a: string, bName: string): boolean {
  const ta = nameTokens(a), tb = nameTokens(bName);
  if (!ta.length || !tb.length) return false;
  const [small, big] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  const set = new Set(big);
  // Orden distinto de nombre y apellidos, o un apellido omitido: se acepta si coinciden al menos dos palabras.
  if (small.length >= 2 && small.every((w) => set.has(w))) return true;
  return ta.join(" ") === tb.join(" ");
}

function sellerCountry(doc: ExpenseDocCheck): string | null {
  if (doc.paisProveedor) return doc.paisProveedor;
  const id = (doc.nifProveedor ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (/^ES/.test(id) && id.length === 11) return "ES";
  if (/^(?:\d{8}[A-Z]|[XYZ]\d{7}[A-Z]|[ABCDEFGHJNPQRSUVW]\d{7}[A-Z0-9])$/.test(id)) return "ES";
  return null;
}

export type DocWarning = { kind: "recipient" | "incomplete" | "name"; text: string; details: string[] };

export function checkExpenseDoc(
  e: Pick<Expense, "docCheck" | "file">,
  settings: Pick<Settings, "nif" | "nombre">,
  locale: string,
): DocWarning[] {
  const doc = e.docCheck ? normalizeDocCheck(e.docCheck) : null;
  if (!doc) return [];
  if (doc.fileId && doc.fileId !== e.file?.id) return [];
  const fr = locale === "fr";
  const out: DocWarning[] = [];
  const userNif = normalizeNif(settings.nif);
  const buyerNif = normalizeNif(doc.receptorNif);
  const userName = (settings.nombre ?? "").trim();
  const country = sellerCountry(doc);
  const foreign = !!country && country !== "ES";

  const simplified = doc.tipoDocumento === "factura_simplificada";
  const other = doc.tipoDocumento === "otro";
  const nifMissing = !buyerNif;
  const nifMismatch = !!buyerNif && !!userNif && buyerNif !== userNif;
  const irpf = fr
    ? "Cela peut rester une dépense pour l'IRPF si elle est justifiée."
    : "Puede seguir siendo gasto para el IRPF si está justificado.";

  const details: string[] = [];
  if (nifMissing) {
    if (foreign && !doc.receptorNombre) details.push(fr ? "Ni ton nom ni ton NIF n'ont été lus comme destinataire." : "No se ha leído tu nombre ni tu NIF como destinatario.");
    else details.push(fr ? "Le NIF du destinataire n'a pas été trouvé sur le document." : "No se ha encontrado el NIF del destinatario en el documento.");
  } else if (nifMismatch) {
    details.push(fr
      ? `NIF du destinataire lu : ${doc.receptorNif}. NIF de ton profil : ${settings.nif}.`
      : `NIF del destinatario leído: ${doc.receptorNif}. NIF de tu perfil: ${settings.nif}.`);
  }
  if (foreign && !doc.receptorNombre && !nifMissing) {
    details.push(fr ? "Ton nom n'a pas été trouvé comme destinataire." : "No se ha encontrado tu nombre como destinatario.");
  }
  const foreignMissingName = foreign && !doc.receptorNombre;

  if (nifMissing || nifMismatch) {
    out.push({
      kind: "recipient",
      text: (fr
        ? "Ticket ou facture sans ton NIF : l'IVA n'est probablement pas déductible. Demande une facture complète à ton nom."
        : "Ticket o factura sin tu NIF: el IVA probablemente no es deducible. Pide una factura completa a tu nombre.") + " " + irpf,
      details,
    });
  } else if (simplified || other || foreignMissingName) {
    const text = simplified
      ? (fr
        ? "Ticket ou facture simplifiée : vérifie qu'il s'agit d'une facture permettant de déduire l'IVA (ton nom, ton NIF, ton adresse et l'IVA détaillé). Sinon, l'IVA n'est probablement pas déductible. Demande une facture complète à ton nom."
        : "Ticket o factura simplificada: comprueba que permite deducir el IVA (tu nombre, tu NIF, tu domicilio y el IVA desglosado). Si no, el IVA probablemente no es deducible. Pide una factura completa a tu nombre.")
      : other
        ? (fr
          ? "Ce document ne semble pas être une facture complète : l'IVA n'est probablement pas déductible. Demande une facture complète à ton nom."
          : "Este documento no parece una factura completa: el IVA probablemente no es deducible. Pide una factura completa a tu nombre.")
        : (fr
          ? "Facture étrangère : ton nom n'a pas été trouvé comme destinataire. Vérifie le document et, si besoin, demande une facture complète à ton nom."
          : "Factura extranjera: no se ha encontrado tu nombre como destinatario. Revisa el documento y, si hace falta, pide una factura completa a tu nombre.");
    out.push({ kind: "recipient", text: text + " " + irpf, details });
  }

  // Diferencias de nombre: aviso prudente, aparte si el NIF coincide.
  const nameMismatch = !!userName && !!doc.receptorNombre && !namesMatch(userName, doc.receptorNombre);
  const nameMissingDomestic = !foreign && !doc.receptorNombre && !nifMissing;
  if (nameMismatch || nameMissingDomestic) {
    if (out.length === 0) {
      out.push({
        kind: "name",
        text: nameMismatch
          ? (fr
            ? `Le nom du destinataire lu (${doc.receptorNombre}) ne semble pas correspondre à celui de ton profil (${userName}). Vérifie le document : sinon, l'IVA n'est probablement pas déductible.`
            : `El nombre del destinatario leído (${doc.receptorNombre}) no parece coincidir con el de tu perfil (${userName}). Revisa el documento: si no, el IVA probablemente no es deducible.`)
          : (fr
            ? "Le nom du destinataire n'a pas été trouvé sur le document. Vérifie-le : s'il manque, l'IVA n'est probablement pas déductible."
            : "No se ha encontrado el nombre del destinatario en el documento. Revísalo: si falta, el IVA probablemente no es deducible."),
        details: [],
      });
    } else {
      out[0].details.push(nameMismatch
        ? (fr
          ? `Nom du destinataire lu : ${doc.receptorNombre}. Nom de ton profil : ${userName}.`
          : `Nombre del destinatario leído: ${doc.receptorNombre}. Nombre de tu perfil: ${userName}.`)
        : (fr ? "Le nom du destinataire n'a pas été trouvé." : "No se ha encontrado el nombre del destinatario."));
    }
  }

  const missing: string[] = [];
  const spanishRules = !foreign || doc.ivaEspanol === true;
  if (spanishRules) {
    if (!doc.nifProveedor) missing.push(fr ? "NIF du fournisseur" : "NIF del proveedor");
    if (!doc.numeroFactura) missing.push(fr ? "numéro de facture" : "número de factura");
    if (!doc.fecha) missing.push(fr ? "date" : "fecha");
    const exempt = doc.motivoSinIva != null && !doc.cuotaIva;
    if (!exempt) {
      const separated =
        doc.baseImponible != null &&
        doc.ivaDesglosado !== false &&
        (doc.ivaDesglosado === true || (doc.tipoIva != null && doc.cuotaIva != null));
      if (!separated) {
        missing.push(fr ? "base, taux et montant de l'IVA séparés" : "base, tipo y cuota de IVA por separado");
      }
    } else if (doc.baseImponible == null) {
      missing.push(fr ? "base imposable" : "base imponible");
    }
  }
  if (missing.length) {
    out.push({
      kind: "incomplete",
      text: fr
        ? `Facture incomplète : données non trouvées sur le document (${missing.join(", ")}). Vérifie l'original ; si elles manquent, l'IVA n'est probablement pas déductible.`
        : `Factura incompleta: no se han encontrado en el documento estos datos (${missing.join(", ")}). Revisa el original; si faltan, el IVA probablemente no es deducible.`,
      details: [],
    });
  }
  return out;
}

export function docTypeLabel(t: ExpenseDocCheck["tipoDocumento"], locale: string): string {
  const fr = locale === "fr";
  if (t === "factura_completa") return fr ? "Facture complète" : "Factura completa";
  if (t === "factura_simplificada") return fr ? "Ticket / facture simplifiée" : "Ticket / factura simplificada";
  if (t === "otro") return fr ? "Autre document" : "Otro documento";
  return fr ? "Non déterminé" : "No determinado";
}
