import type { ExtractedExpense } from "./expense-extract";

/**
 * Lecteur déterministe de factures reçues à partir du texte d'un PDF (sans IA, sans clé API).
 * Utilisé en repli quand Vercel AI Gateway n'est pas disponible.
 */

type Cat = NonNullable<ExtractedExpense["categoria"]>;

const MONTHS: Record<string, number> = {};
const addMonths = (n: number, ...names: string[]) => names.forEach((m) => (MONTHS[m] = n));
addMonths(1, "january", "jan", "janvier", "janv", "enero", "ene", "januar", "gennaio", "janeiro");
addMonths(2, "february", "feb", "fevrier", "fevr", "febrero", "februar", "febbraio", "fevereiro");
addMonths(3, "march", "mar", "mars", "marzo", "marz", "marco");
addMonths(4, "april", "apr", "avril", "avr", "abril", "abr", "aprile");
addMonths(5, "may", "mai", "mayo", "maggio", "maio");
addMonths(6, "june", "jun", "juin", "junio", "juni", "giugno", "junho");
addMonths(7, "july", "jul", "juillet", "juil", "julio", "juli", "luglio", "julho");
addMonths(8, "august", "aug", "aout", "agosto", "ago", "agost");
addMonths(9, "september", "sep", "sept", "septembre", "septiembre", "settembre", "setembro");
addMonths(10, "october", "oct", "octobre", "octubre", "oktober", "ottobre", "outubro");
addMonths(11, "november", "nov", "novembre", "noviembre", "novembre", "november");
addMonths(12, "december", "dec", "decembre", "diciembre", "dic", "dezember", "dez", "dicembre", "dezembro");

function strip(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

const pad = (n: number) => String(n).padStart(2, "0");

function mkDate(y: number, m: number, d: number): string | null {
  if (y < 100) y += 2000;
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

type DateHit = { iso: string; index: number; end: number };

/** Toutes les dates reconnues dans le texte, dans l'ordre d'apparition. `us` : format mois/jour si ambigu. */
export function findDates(text: string, us = false): DateHit[] {
  const t = strip(text);
  const hits: DateHit[] = [];
  const taken: [number, number][] = [];
  const free = (a: number, b: number) => !taken.some(([x, y]) => a < y && b > x);
  const push = (iso: string | null, a: number, b: number) => {
    if (!iso || !free(a, b)) return;
    hits.push({ iso, index: a, end: b });
    taken.push([a, b]);
  };
  for (const m of t.matchAll(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/g)) {
    push(mkDate(+m[1], +m[2], +m[3]), m.index!, m.index! + m[0].length);
  }
  const monthAlt = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");
  // 30 October 2026 / 30 de octubre de 2026 / 30 oct. 2026 / 1er janvier 2026
  const reDmy = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th|er)?\\.?\\s+(?:de\\s+)?(${monthAlt})\\.?,?\\s+(?:de\\s+|of\\s+)?(\\d{4})\\b`, "g");
  for (const m of t.matchAll(reDmy)) push(mkDate(+m[3], MONTHS[m[2]], +m[1]), m.index!, m.index! + m[0].length);
  // October 30, 2026 / Oct 30 2026
  const reMdy = new RegExp(`\\b(${monthAlt})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "g");
  for (const m of t.matchAll(reMdy)) push(mkDate(+m[3], MONTHS[m[1]], +m[2]), m.index!, m.index! + m[0].length);
  for (const m of t.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/g)) {
    const a = +m[1], b = +m[2];
    let d = a, mo = b;
    if (us && a <= 12) { mo = a; d = b; }
    if (mo > 12 && d <= 12) { mo = a; d = b; } // 10/29/2026 → US
    push(mkDate(+m[3], mo, d), m.index!, m.index! + m[0].length);
  }
  return hits.sort((x, y) => x.index - y.index);
}

const ISSUE_LABEL = /(date of issue|invoice date|issue date|date issued|issued on|issued|receipt date|billing date|date paid|payment date|fecha de expedicion|fecha de emision|fecha factura|fecha de factura|fecha|date d'emission|date de facture|date de la facture|date|rechnungsdatum|datum)/;
const AVOID_LABEL = /(due|vencimiento|echeance|payment due|period|periodo|periode|service|servicio|from|to\b|start|end|expiry|expires|renewal|next|valid)/;

function pickDate(text: string, us: boolean): string | null {
  const t = strip(text);
  const hits = findDates(text, us);
  if (!hits.length) return null;
  let best: { iso: string; score: number } | null = null;
  for (const h of hits) {
    const before = t.slice(Math.max(0, h.index - 40), h.index);
    // texte depuis le dernier saut de ligne / séparateur proche
    const ctx = before.replace(/[\n|]/g, " ");
    let score = 0;
    const lab = ctx.match(new RegExp(ISSUE_LABEL.source + "[^a-z0-9]{0,6}$"));
    if (lab) score += 3;
    else if (ISSUE_LABEL.test(ctx.slice(-25))) score += 1;
    if (AVOID_LABEL.test(ctx.slice(-22))) score -= 3;
    if (!best || score > best.score) best = { iso: h.iso, score };
  }
  return best!.iso;
}

/** '1,234.50' / '1.234,50' / '13,00' / '13.00' / '1 234,50' → number */
export function parseAmount(raw: string): number | null {
  let s = raw.replace(/[\s\u00a0\u202f']/g, "");
  const neg = /^-|^\(.*\)$/.test(s);
  s = s.replace(/[()\-+]/g, "");
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  const lastComma = s.lastIndexOf(","), lastDot = s.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) {
    if (lastComma > lastDot) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (lastComma >= 0) {
    const parts = s.split(",");
    if (parts.length === 2 && parts[1].length !== 3) s = parts[0] + "." + parts[1];
    else if (parts.length === 2 && parts[1].length === 3 && parts[0].length <= 3 && !/^\d{1,3}$/.test(parts[0])) s = parts.join("");
    else s = parts.join("");
  } else if (lastDot >= 0) {
    const parts = s.split(".");
    if (parts.length > 2) s = parts.join("");
    else if (parts[1].length === 3 && parts[0].length <= 3 && parts[0] !== "0" && !/^0/.test(parts[0]) && s.length >= 5) {
      // '1.234' ambigu : en facture un montant à 3 décimales est rare → séparateur de milliers
      s = parts.join("");
    }
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return neg ? -n : n;
}

const CUR = "(?:€|EUR|\$|US\$|USD|£|GBP)";
const NUM = "-?\\(?\\d[\\d.,\\s\\u00a0\\u202f]*\\d|\\d\\)?";
const AMOUNT_RE = new RegExp(`(${CUR})?\\s*(${NUM})\\s*(${CUR})?`, "g");

type Amount = { value: number; currency: string | null; index: number };

function curCode(c: string | undefined): string | null {
  if (!c) return null;
  if (c === "€" || c === "EUR") return "EUR";
  if (c === "$" || c === "US$" || c === "USD") return "USD";
  if (c === "£" || c === "GBP") return "GBP";
  return null;
}

/** Montants d'une ligne (ignore pourcentages, dates, n° de TVA, quantités sans décimales). */
function amountsIn(line: string): Amount[] {
  const out: Amount[] = [];
  // retirer les dates et pourcentages
  let l = line;
  for (const h of findDates(line).reverse()) l = l.slice(0, h.index) + " ".repeat(h.end - h.index) + l.slice(h.end);
  l = l.replace(/\d[\d.,]*\s*%/g, (m) => " ".repeat(m.length));
  for (const m of l.matchAll(AMOUNT_RE)) {
    const raw = m[2];
    const hasCur = !!(m[1] || m[3]);
    const hasDec = /[.,]\d{2}\b|[.,]\d{2}$/.test(raw.trim());
    if (!hasCur && !hasDec) continue;
    const v = parseAmount(raw);
    if (v == null) continue;
    out.push({ value: v, currency: curCode(m[1]) ?? curCode(m[3]), index: m.index! });
  }
  return out;
}

type Kind = "total" | "base" | "vat" | "due";
const LABELS: { kind: Kind; re: RegExp; prio: number }[] = [
  { kind: "total", re: /\b(grand total|total amount|invoice total|total invoice|total factura|total de la factura|importe total|montant total|total ttc|total a pagar|total due|total)\b/, prio: 3 },
  { kind: "due", re: /\b(amount due|balance due|amount paid|total paid|paid|importe pagado|montant paye|amount charged)\b/, prio: 2 },
  { kind: "base", re: /\b(subtotal|sub total|sub-total|base imponible|base|net amount|total net|total excl\w*\.?\s*(?:vat|tax)?|total ht|montant ht|importe neto|neto|net)\b/, prio: 3 },
  { kind: "vat", re: /\b(vat|iva|tva|tax|sales tax|mwst|ust|impuesto)\b/, prio: 3 },
];

function detectCurrency(text: string): string | null {
  const codes = new Map<string, number>();
  const bump = (c: string | null, n = 1) => c && codes.set(c, (codes.get(c) ?? 0) + n);
  for (const line of text.split("\n")) for (const a of amountsIn(line)) bump(a.currency);
  const iso = text.match(/\b(?:currency|moneda|devise)\s*[:\-]?\s*(EUR|USD|GBP)\b/i);
  if (iso) bump(iso[1].toUpperCase(), 3);
  if (!codes.size) return /€|\bEUR\b/.test(text) ? "EUR" : /\$|\bUSD\b/.test(text) ? "USD" : /£|\bGBP\b/.test(text) ? "GBP" : null;
  return [...codes.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

const SUFFIX = /\b(LLP|L\.L\.P\.|LLC|L\.L\.C\.|Ltd\.?|Limited|LTD|Inc\.?|Incorporated|Corp\.?|Corporation|S\.L\.U\.?|S\.L\.?|SL|S\.A\.U\.?|S\.A\.|SA|SAS|SASU|SARL|S\.A\.R\.L\.|GmbH|UG|AG|B\.V\.|BV|N\.V\.|PLC|P\.L\.C\.|Pty\.?\s?Ltd\.?|Oy|AB|ApS|S\.r\.l\.|Srl|SpA|S\.p\.A\.|SE|DAC|Lda)\s*\.?$/;
const NOT_SUPPLIER = /(invoice|factura|facture|receipt|recibo|bill to|billed to|facturar a|facturado a|cliente|customer|sold to|ship to|description|descripcion|date|fecha|total|amount|page|www\.|http|@|vat|nif|cif|tax id)/i;

function cleanName(s: string): string {
  return s.replace(/\s+/g, " ").replace(/^[:\-–\s]+|[\s,;|]+$/g, "").trim();
}

function pickSupplier(lines: string[], customerHint: string | null): string | null {
  const labelRe = /^(?:(?:from|bill from|billed by|sold by|supplier|vendor|issued by|seller|emisor|proveedor|fournisseur|émetteur|emetteur|vendeur)\b\s*[:\-]?|de\s*[:\-])\s*(.*)$/i;
  for (let i = 0; i < Math.min(lines.length, 60); i++) {
    const m = lines[i].match(labelRe);
    if (!m) continue;
    const cand = cleanName(m[1]) || cleanName(lines[i + 1] ?? "");
    if (cand && cand.length >= 2 && cand.length <= 120 && !NOT_SUPPLIER.test(cand)) return cand;
  }
  // lignes avec suffixe juridique, en évitant le bloc client
  const billTo = lines.findIndex((l) => /\b(bill to|billed to|invoice to|sold to|customer|facturar a|facturado a|cliente|destinataire|facturé à|adresse de facturation)\b/i.test(l));
  const cands: { name: string; i: number }[] = [];
  lines.forEach((l, i) => {
    const parts = l.split(/\s{3,}|\s\|\s|\t/).map(cleanName).filter(Boolean);
    for (const p of parts.length ? parts : [cleanName(l)]) {
      if (p.length < 3 || p.length > 90) continue;
      if (!SUFFIX.test(p)) continue;
      if (NOT_SUPPLIER.test(p) && !/^[A-Z]/.test(p)) continue;
      if (/\b(vat|nif|registration|registered|company (?:no|number)|reg\.? no)\b/i.test(p)) continue;
      if (customerHint && strip(p).includes(strip(customerHint))) continue;
      cands.push({ name: p, i });
    }
  });
  if (!cands.length) {
    // texte sans vraies lignes : « … Nexlev Analytics LLP 71-75 … »
    const inline = /(?:^|\s)((?:[A-Z0-9][\w&.'’\-]*\s+){1,6}(?:LLP|LLC|Ltd\.?|Limited|Inc\.?|GmbH|S\.L\.?|S\.A\.|SAS|SARL|B\.V\.|PLC))(?=\s|,|$)/g;
    lines.slice(0, 12).forEach((l, i) => {
      for (const m of l.matchAll(inline)) {
        const p = cleanName(m[1].replace(/^(?:Invoice|Receipt|Factura|Facture)\s+/i, ""));
        if (p.length >= 3 && !NOT_SUPPLIER.test(p)) cands.push({ name: p, i });
      }
    });
  }
  if (cands.length) {
    const outside = billTo >= 0 ? cands.filter((c) => c.i < billTo || c.i > billTo + 6) : cands;
    const pool = outside.length ? outside : cands;
    pool.sort((a, b) => a.i - b.i);
    return pool[0].name;
  }
  // repli : première ligne « titre » en haut du document
  for (const l of lines.slice(0, 8)) {
    const p = cleanName(l.split(/\s{3,}|\s\|\s/)[0] ?? "");
    if (p.length >= 2 && p.length <= 70 && !NOT_SUPPLIER.test(p) && /[A-Za-z]/.test(p) && !/\d{3,}/.test(p)) return p;
  }
  return null;
}

const VAT_ID_RE = /\b(AT|BE|BG|CY|CZ|DE|DK|EE|EL|GR|ES|FI|FR|HR|HU|IE|IT|LT|LU|LV|MT|NL|PL|PT|RO|SE|SI|SK|GB|XI|CHE?|NO)[\s\-.]?([A-Z0-9]{2}[\s\-.]?[A-Z0-9]{5,10})\b/g;

const COUNTRY_WORDS: [RegExp, string][] = [
  [/\b(united kingdom|england|scotland|wales|royaume-uni|reino unido|london|londres|manchester|edinburgh|\buk\b)/, "GB"],
  [/\b(united states|estados unidos|etats-unis|u\.s\.a\.|usa|delaware|california|san francisco|new york|wilmington)\b/, "US"],
  [/\b(spain|espana|espagne|madrid|barcelona|valencia|sevilla)\b/, "ES"],
  [/\b(ireland|irlanda|irlande|dublin)\b/, "IE"],
  [/\b(france|paris|francia)\b/, "FR"],
  [/\b(germany|deutschland|alemania|allemagne|berlin|munich)\b/, "DE"],
  [/\b(netherlands|nederland|paises bajos|pays-bas|amsterdam)\b/, "NL"],
  [/\b(luxembourg|luxemburgo)\b/, "LU"],
  [/\b(belgium|belgique|belgica|brussels|bruxelles)\b/, "BE"],
  [/\b(portugal|lisboa|lisbon)\b/, "PT"],
  [/\b(italy|italia|italie|milano|roma)\b/, "IT"],
  [/\b(estonia|tallinn)\b/, "EE"],
  [/\b(cyprus|chipre|chypre)\b/, "CY"],
  [/\b(malta)\b/, "MT"],
  [/\b(switzerland|suisse|suiza|zurich)\b/, "CH"],
  [/\b(canada|toronto|ontario)\b/, "CA"],
  [/\b(singapore|singapur)\b/, "SG"],
  [/\b(united arab emirates|dubai)\b/, "AE"],
  [/\b(australia|sydney)\b/, "AU"],
  [/\b(cayman|british virgin|seychelles|panama)\b/, "KY"],
];

const EU = new Set(["AT","BE","BG","CY","CZ","DE","DK","EE","GR","EL","FI","FR","HR","HU","IE","IT","LT","LU","LV","MT","NL","PL","PT","RO","SE","SI","SK"]);

function pickCountry(lines: string[], supplier: string | null, vatIds: { cc: string; line: number }[]): string | null {
  const t = strip(lines.join("\n"));
  // 1) NIF/VAT de l'émetteur : celui qui n'est pas dans le bloc client si possible
  const billTo = lines.findIndex((l) => /\b(bill to|billed to|invoice to|sold to|customer|facturar a|facturado a|cliente|facturé à)\b/i.test(l));
  if (vatIds.length) {
    const issuer = billTo >= 0 ? vatIds.filter((v) => v.line < billTo || v.line > billTo + 6) : vatIds;
    const v = (issuer.length ? issuer : vatIds)[0];
    const cc = v.cc === "XI" ? "GB" : v.cc === "CHE" ? "CH" : v.cc === "EL" ? "GR" : v.cc;
    return cc;
  }
  // 2) autour du nom du fournisseur
  if (supplier) {
    const i = lines.findIndex((l) => l.includes(supplier));
    if (i >= 0) {
      const near = strip(lines.slice(i, i + 7).join("\n"));
      for (const [re, cc] of COUNTRY_WORDS) if (re.test(near)) return cc;
    }
  }
  for (const [re, cc] of COUNTRY_WORDS) if (re.test(t)) return cc;
  return null;
}

const INV_NO_RE = /(?:invoice\s*(?:number|no\.?|num\.?|#|id)|receipt\s*(?:number|no\.?|#)|n[º°o]?\.?\s*(?:de\s*)?factura|factura\s*(?:n[º°o]?\.?|num\.?|#|numero)?|numero\s*de\s*factura|n[º°]\s*de\s*facture|facture\s*n[º°o]?\.?|num[ée]ro\s*de\s*facture|rechnungsnummer|reference\s*(?:number)?|referencia)\s*[:#]?\s*([A-Z0-9][A-Z0-9\-\/.]{1,40})/i;

function pickInvoiceNo(lines: string[]): string | null {
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(INV_NO_RE);
    if (m) {
      let v = m[1].replace(/[.,;:]+$/, "");
      // « Factura » suivi d'un mot courant
      if (/^(date|fecha|to|de|del|total|number|no|nº)$/i.test(v)) {
        const rest = lines[i].slice(m.index! + m[0].length).trim().split(/\s+/)[0];
        if (rest && /\d/.test(rest)) v = rest;
        else if (lines[i + 1] && /^[A-Z0-9][A-Z0-9\-\/]{2,}$/i.test(lines[i + 1].trim()) && /\d/.test(lines[i + 1])) v = lines[i + 1].trim();
        else continue;
      }
      if (!/\d/.test(v)) continue;
      if (/^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}$/.test(v)) continue;
      return v;
    }
  }
  return null;
}

function pickConcept(lines: string[]): string | null {
  const hdr = lines.findIndex((l) => /\b(description|descripci[oó]n|d[ée]signation|concepto|item|details)\b/i.test(l) && /\b(amount|importe|montant|qty|cantidad|price|precio|total|quantit[ée])\b/i.test(l));
  if (hdr >= 0) {
    for (const l of lines.slice(hdr + 1, hdr + 4)) {
      const p = cleanName(l.replace(new RegExp(AMOUNT_RE.source, "g"), " ").replace(/\s+\d+\s*$/, ""));
      const c = cleanName(p.replace(/\s+\d+(?:[.,]\d+)?\s*$/, "").replace(/\s*(?:€|\$|£|EUR|USD|GBP)\s*$/, ""));
      if (c.length >= 3 && /[A-Za-z]{3}/.test(c) && !/^(subtotal|total|amount due|description|qty)/i.test(c) && !/^(qty|unit price|amount|cantidad|precio|importe)\b/i.test(c)) return c.slice(0, 120);
    }
  }
  return null;
}

function pickCategory(text: string): Cat | null {
  const t = strip(text);
  if (/(seguridad social|cuota de autonomo|reta\b|tesoreria general)/.test(t)) return "cuota_autonomo";
  if (/(gestoria|asesoria|accounting services|tax advis|consultoria fiscal)/.test(t)) return "gestoria";
  if (/(subscription|suscripcion|abonnement|saas|software|plan\b|license|licence|hosting|domain|api|credits?\b)/.test(t)) return "software";
  if (/(advertis|publicidad|publicite|promoted|ads\b)/.test(t)) return "publicidad";
  if (/(internet|fibra|movil|mobile|telefono|telephone|phone)/.test(t)) return "telefono";
  if (/(course|curso|formation|formacion|training)/.test(t)) return "formacion";
  if (/(fee|commission|comision|exchange)/.test(t)) return "comisiones";
  if (/(laptop|ordenador|monitor|keyboard|hardware|computer)/.test(t)) return "equipos";
  if (/(electricidad|electricity|agua|water|gas\b)/.test(t)) return "suministros";
  if (/(flight|vuelo|hotel|train|tren|uber|taxi)/.test(t)) return "viajes";
  return null;
}

export type LocalParse = { fields: ExtractedExpense; notes: string[] };

export function parseInvoiceText(text: string, opts: { customerName?: string | null } = {}): LocalParse {
  let norm = text.replace(/\r/g, "").replace(/\u00a0/g, " ");
  if (norm.split("\n").filter((l) => l.trim()).length < 4) {
    norm = norm.replace(
      /\s+(?=(?:Invoice (?:number|no|date)|Date of issue|Date paid|Receipt number|Bill to|Billed to|Subtotal|Total|Amount due|VAT\b|Tax\b|Description|Reverse charge|Factura n|Fecha|Base imponible|IVA\b|Cliente|Facture n|Date de|Total HT|Total TTC|TVA\b))/g,
      "\n",
    );
  }
  const lines = norm.split("\n").map((l) => l.replace(/\s+$/, "").trim()).filter(Boolean);
  const flat = lines.join("\n");
  const low = strip(flat);
  const notes: string[] = [];

  const vatIds: { cc: string; id: string; line: number }[] = [];
  lines.forEach((l, i) => {
    for (const m of l.toUpperCase().matchAll(VAT_ID_RE)) {
      if (!/\d/.test(m[2])) continue;
      vatIds.push({ cc: m[1], id: m[1] + m[2].replace(/[\s\-.]/g, ""), line: i });
    }
  });

  const supplier = pickSupplier(lines, opts.customerName ?? null);
  const country = pickCountry(lines, supplier, vatIds);
  const us = country === "US";
  const fecha = pickDate(flat, us);
  const numeroFactura = pickInvoiceNo(lines);

  // NIF du fournisseur : premier VAT id qui n'est pas espagnol du client ; simple heuristique
  let nifProveedor: string | null = null;
  if (vatIds.length) {
    const billTo = lines.findIndex((l) => /\b(bill to|billed to|invoice to|sold to|customer|facturar a|facturado a|cliente|facturé à)\b/i.test(l));
    const issuer = billTo >= 0 ? vatIds.filter((v) => v.line < billTo || v.line > billTo + 6) : vatIds;
    nifProveedor = (issuer.length ? issuer[0] : billTo >= 0 ? undefined : vatIds[0])?.id ?? null;
    if (!nifProveedor && country && vatIds[0] && vatIds[0].cc.startsWith(country)) nifProveedor = vatIds[0].id;
  }
  if (!nifProveedor) {
    const m = flat.match(/\b(?:VAT(?:\s*(?:ID|No\.?|Number|Reg\.?\s*No\.?))?|NIF|CIF|Tax ID|EIN)\s*[:#]?\s*([A-Z]{0,2}[\s\-]?[A-Z0-9][\d\s\-]{6,12}[A-Z0-9]?)\b/i);
    if (m && /\d/.test(m[1])) {
      const ln = flat.slice(0, m.index!).split("\n").length - 1;
      const bt = lines.findIndex((l) => /\b(bill to|billed to|invoice to|sold to|customer|facturar a|facturado a|cliente|factur[ée] à)\b/i.test(l));
      if (!(bt >= 0 && ln >= bt && ln <= bt + 6)) nifProveedor = m[1].replace(/\s+/g, "").toUpperCase();
    }
  }

  // Montants
  const found: Record<Kind, { value: number; currency: string | null; prio: number }[]> = { total: [], base: [], vat: [], due: [] };
  lines.forEach((line, i) => {
    const l = strip(line);
    for (const lab of LABELS) {
      if (!lab.re.test(l)) continue;
      if (lab.kind === "total" && /\b(subtotal|sub total|sub-total|total excl|total net|total ht|total before|total vat|total tax|total iva)\b/.test(l)) continue;
      if (lab.kind === "base" && /\b(vat|iva|tax)\b/.test(l) && !/excl/.test(l)) continue;
      if (lab.kind === "vat") {
        if (/\b(vat|tax)\s*(id|no\.?|number|reg|registration)\b|\b(nif|cif)\b|reverse charge|sujeto pasivo/.test(l) && !amountsIn(line).length) continue;
        if (/\b(excl|excluding|before|hors|sin)\b/.test(l)) continue;
      }
      let amts = amountsIn(line);
      // montant sur la ligne suivante (mise en page colonne)
      if (!amts.length && lines[i + 1] && amountsIn(lines[i + 1]).length && !/[a-z]{3}/i.test(strip(lines[i + 1]).replace(/eur|usd|gbp/g, ""))) amts = amountsIn(lines[i + 1]);
      if (!amts.length) continue;
      const a = amts[amts.length - 1];
      const labelPos = l.search(lab.re);
      const after = amts.filter((x) => x.index >= labelPos);
      const chosen = after.length ? after[after.length - 1] : a;
      found[lab.kind].push({ value: chosen.value, currency: chosen.currency, prio: lab.prio });
      break;
    }
  });

  let total = found.total.length ? found.total[found.total.length - 1].value : found.due.length ? found.due[found.due.length - 1].value : null;
  // « Amount due » prioritaire s'il existe et qu'il n'y a qu'un total
  let base = found.base.length ? found.base[0].value : null;
  let vat: number | null = found.vat.length ? found.vat[found.vat.length - 1].value : null;
  let vatRate: number | null = null;
  for (const line of lines) {
    const l = strip(line);
    if (/\b(vat|iva|tva|tax)\b/.test(l)) {
      const m = l.match(/(\d{1,2}(?:[.,]\d+)?)\s*%/);
      if (m) { vatRate = Number(m[1].replace(",", ".")); break; }
    }
  }

  const rcText = /(reverse charge|reverse-charge|inversion del sujeto pasivo|sujeto pasivo|autoliquidaci[oó]n|autoliquidation|article 196|art\.? 196|steuerschuldnerschaft|customer to account for|recipient is liable|vat to be accounted for by the recipient|tax to be paid on reverse)/.test(low);
  const exemptText = /(exent[oa] de iva|vat exempt|exempt from vat|exonere de tva|iva exento)/.test(low);

  const moneda = detectCurrency(flat) ?? found.total[0]?.currency ?? null;

  // Cohérence
  if (vat == null && base != null && total != null && Math.abs(base - total) < 0.005) vat = 0;
  if (base == null && total != null && vat != null) base = Math.round((total - vat) * 100) / 100;
  if (total == null && base != null && vat != null) total = Math.round((base + vat) * 100) / 100;
  if (base == null && total != null && (vat == null || vat === 0)) base = total;
  if (vat == null && base != null && total != null) vat = Math.round((total - base) * 100) / 100;
  if (vat == null && rcText) vat = 0;

  const foreign = !!country && country !== "ES";
  const origin = country ? (country === "ES" ? "ES" : EU.has(country) ? "UE" : "NOUE") : null;
  const inversionSujetoPasivo = rcText || (foreign && (vat === 0 || vat == null) && vatIds.length >= 1 && !exemptText);

  let tipoIva: ExtractedExpense["tipoIva"] = null;
  if (exemptText && !rcText) tipoIva = "exento";
  else if (vat === 0 || inversionSujetoPasivo) tipoIva = "0";
  else if (vatRate != null && ["21", "10", "4"].includes(String(Math.round(vatRate)))) tipoIva = String(Math.round(vatRate)) as "21" | "10" | "4";
  else if (vat != null && base) {
    const r = Math.round((vat / base) * 100);
    if ([21, 10, 4].includes(r)) tipoIva = String(r) as "21" | "10" | "4";
  }

  if (moneda && moneda !== "EUR") notes.push(`currency:${moneda}:${total ?? base ?? ""}`);
  void origin;

  return {
    fields: {
      fecha,
      proveedor: supplier,
      nifProveedor,
      numeroFactura,
      concepto: pickConcept(lines),
      categoria: pickCategory(flat),
      base,
      tipoIva,
      cuotaIva: vat,
      total,
      moneda,
      paisProveedor: country,
      inversionSujetoPasivo,
    },
    notes,
  };
}
