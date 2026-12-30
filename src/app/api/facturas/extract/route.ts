import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { generateObject, type ModelMessage } from "ai";
import { hasWriteAccess, PAYWALL_RESPONSE } from "@/lib/subscription";
import {
  INVOICE_IMPORT_SYSTEM,
  cleanInvoiceImport,
  invoiceImportSchema,
  type ExtractedInvoice,
} from "@/lib/invoice-import-extract";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Même modèle que la lecture des gastos (surchargeable par AI_GATEWAY_MODEL). */
const MODEL = process.env.AI_GATEWAY_MODEL || "google/gemini-2.5-flash";
const MAX_UPLOAD = 4_000_000;

async function run(messages: ModelMessage[]) {
  const { object } = await generateObject({
    model: MODEL,
    schema: invoiceImportSchema,
    system: INVOICE_IMPORT_SYSTEM,
    messages,
    maxRetries: 1,
  });
  return object;
}

async function pdfText(buf: Buffer): Promise<string> {
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(buf)), { mergePages: true });
    return typeof text === "string" ? text : "";
  } catch (e) {
    console.error("unpdf extractText", e);
    return "";
  }
}

function detectKind(buf: Buffer, mime: string, name: string): "pdf" | "jpeg" | "png" | null {
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length > 4 && buf.subarray(0, 4).toString("hex") === "89504e47") return "png";
  void mime;
  void name;
  return null;
}

/**
 * Lecture d'une factura déjà émise par l'utilisateur (import).
 * Entrée : multipart « file » (PDF, JPG, PNG, ≤ 4 Mo). Rien n'est enregistré ici : le client affiche un formulaire de relecture.
 * 1) Vercel AI Gateway ; 2) repli : texte du PDF (unpdf) renvoyé à l'IA.
 * Échecs (HTTP 200) : error = "scan" (PDF sans texte), "image" (photo : IA requise), "unreadable", "unavailable".
 */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!(await hasWriteAccess(userId))) {
    return NextResponse.json(PAYWALL_RESPONSE, { status: 402 });
  }
  const ct = req.headers.get("content-type") || "";
  if (!ct.includes("multipart/form-data")) return NextResponse.json({ error: "Payload invalide" }, { status: 400 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Payload invalide" }, { status: 400 });
  if (file.size > MAX_UPLOAD) return NextResponse.json({ error: "Fichier trop volumineux" }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = detectKind(buf, file.type, file.name);
  if (!kind) return NextResponse.json({ error: "Type de fichier non accepté" }, { status: 415 });
  const isPdf = kind === "pdf";
  const prompt = { type: "text" as const, text: "Extrae los campos de esta factura emitida por el usuario a su cliente." };

  let text: string | null = null;
  try {
    let obj: ExtractedInvoice;
    if (isPdf) {
      try {
        obj = await run([{ role: "user", content: [prompt, { type: "file", data: buf, mediaType: "application/pdf" }] }]);
      } catch (e) {
        text = await pdfText(buf);
        if (!text.trim()) throw e;
        obj = await run([{ role: "user", content: [prompt, { type: "text", text: text.slice(0, 30000) }] }]);
      }
    } else {
      obj = await run([
        { role: "user", content: [prompt, { type: "image", image: buf, mediaType: kind === "png" ? "image/png" : "image/jpeg" }] },
      ]);
    }
    const res = cleanInvoiceImport(obj);
    const f = res.fields;
    const useful = !!(f.numeroFactura || f.fechaEmision || f.clienteNombre || f.baseImponible != null || f.total != null);
    if (!useful) return NextResponse.json({ ok: false, error: "unreadable" });
    return NextResponse.json({ ok: true, source: "ai", model: MODEL, ...res });
  } catch (err) {
    console.error("POST /api/facturas/extract (AI Gateway)", err instanceof Error ? err.message : err);
  }

  if (!isPdf) return NextResponse.json({ ok: false, error: "image" });
  if (text == null) text = await pdfText(buf);
  if (text.replace(/\s/g, "").length < 20) return NextResponse.json({ ok: false, error: "scan" });
  try {
    const obj = await run([{ role: "user", content: [prompt, { type: "text", text: text.slice(0, 30000) }] }]);
    const res = cleanInvoiceImport(obj);
    return NextResponse.json({ ok: true, source: "ai-text", model: MODEL, ...res });
  } catch (e) {
    console.error("POST /api/facturas/extract (text)", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "unavailable" });
  }
}
