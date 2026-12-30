import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { generateObject, type ModelMessage } from "ai";
import { prisma } from "@/lib/db";
import { hasWriteAccess, PAYWALL_RESPONSE } from "@/lib/subscription";
import { SYSTEM, aiSchema, clean, type AIExtractedExpense } from "@/lib/expense-extract";
import { buildDocCheck } from "@/lib/expense-doc-check";
import { parseInvoiceText } from "@/lib/invoice-text-parse";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Modèle vision + PDF natif via Vercel AI Gateway (surchargeable par AI_GATEWAY_MODEL). */
const MODEL = process.env.AI_GATEWAY_MODEL || "google/gemini-2.5-flash";
const MAX_UPLOAD = 4_000_000;

async function run(messages: ModelMessage[]) {
  const { object } = await generateObject({ model: MODEL, schema: aiSchema, system: SYSTEM, messages, maxRetries: 1 });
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

type Input = { buf: Buffer; mime: string; name: string };

async function readInput(req: Request, userId: string): Promise<Input | NextResponse> {
  const ct = req.headers.get("content-type") || "";
  if (ct.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Payload invalide" }, { status: 400 });
    if (file.size > MAX_UPLOAD) return NextResponse.json({ error: "Fichier trop volumineux" }, { status: 413 });
    const mime = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "");
    return { buf: Buffer.from(await file.arrayBuffer()), mime, name: file.name };
  }
  let fileId: unknown;
  try {
    ({ fileId } = (await req.json()) as { fileId?: unknown });
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  if (typeof fileId !== "string" || !fileId) return NextResponse.json({ error: "Payload invalide" }, { status: 400 });
  const f = await prisma.proofFile.findUnique({ where: { userId_id: { userId, id: fileId } } }).catch(() => null);
  if (!f) return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  return { buf: Buffer.from(f.data, "base64"), mime: f.mime, name: f.name };
}

/**
 * Lecture d'une facture de dépense.
 * Entrée : JSON { fileId } (pièce déjà stockée, vérifiée contre l'utilisateur) ou multipart « file ».
 * 1) Vercel AI Gateway si disponible ; 2) repli local : texte du PDF (unpdf) + lecteur déterministe, sans clé API.
 * Réponses d'échec (HTTP 200) : error = "scan" (PDF sans texte), "image" (photo : IA requise), "unreadable" (texte trouvé mais rien d'exploitable).
 */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!(await hasWriteAccess(userId))) {
    return NextResponse.json(PAYWALL_RESPONSE, { status: 402 });
  }
  const input = await readInput(req, userId);
  if (input instanceof NextResponse) return input;
  const { buf, mime } = input;
  const isPdf = mime === "application/pdf" || buf.subarray(0, 5).toString("latin1") === "%PDF-";
  const prompt = { type: "text" as const, text: "Extrae los campos de esta factura." };

  let text: string | null = null;
  try {
    let obj: AIExtractedExpense;
    if (isPdf) {
      try {
        obj = await run([{ role: "user", content: [prompt, { type: "file", data: buf, mediaType: "application/pdf" }] }]);
      } catch (e) {
        text = await pdfText(buf);
        if (!text.trim()) throw e;
        obj = await run([{ role: "user", content: [prompt, { type: "text", text: text.slice(0, 30000) }] }]);
      }
    } else {
      obj = await run([{ role: "user", content: [prompt, { type: "image", image: buf, mediaType: mime || "image/jpeg" }] }]);
    }
    return NextResponse.json({ ok: true, source: "ai", model: MODEL, ...clean(obj), docCheck: buildDocCheck(obj) });
  } catch (err) {
    console.error("POST /api/gastos/extract (AI Gateway)", err instanceof Error ? err.message : err);
  }

  // Repli local
  if (!isPdf) return NextResponse.json({ ok: false, error: "image" });
  if (text == null) text = await pdfText(buf);
  if (text.replace(/\s/g, "").length < 20) return NextResponse.json({ ok: false, error: "scan" });
  try {
    const { fields, notes } = parseInvoiceText(text);
    const res = clean(fields);
    const f = res.fields as Record<string, unknown>;
    const useful = !!(f.proveedor || f.fecha || f.total != null || f.base != null || f.numeroFactura);
    if (!useful) return NextResponse.json({ ok: false, error: "unreadable" });
    const warnings = [...res.warnings];
    const cur = notes.find((n) => n.startsWith("currency:"));
    if (cur && !warnings.includes("currency")) warnings.push("currency");
    const currencyNote = cur ? { currency: cur.split(":")[1], amount: Number(cur.split(":")[2]) || null } : null;
    return NextResponse.json({ ok: true, source: "local", ...res, warnings, currencyNote });
  } catch (e) {
    console.error("POST /api/gastos/extract (local)", e);
    return NextResponse.json({ ok: false, error: "unavailable" });
  }
}
