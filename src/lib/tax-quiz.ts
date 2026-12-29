/**
 * Quiz de modelos Hacienda (autónomos en España) — lógica determinista, sin IA.
 * Las casillas citadas son las mismas que en la guía /ayuda. No inventar otras.
 */
import type { Client, CryptoOperation, Expense, Invoice } from "./types";
import { countryByCode } from "./countries";
import { invoiceBase, round2 } from "./format";
import { cobradoEur, inQuarterByCobro, quarterByIndex, type Quarter } from "./tax";
import { reverseChargeSummary, sumExpenses } from "./expenses";

export type ClientZone = "ES" | "UE" | "NOUE";
export type YesNo = "yes" | "no";
export type ForeignExpenses = "none" | "ue" | "noue" | "both";
export type Over50k = "yes" | "no" | "unsure";
/** Divisa en la que el autónomo cobra sus facturas. */
export type Currency = "eur" | "usd" | "crypto";
/** Retención de IRPF aplicada en las facturas: 0 % (sin retención), 7 % (nuevo autónomo) o 15 % (general). */
export type IrpfRate = "0" | "7" | "15";
/** Tipo de actividad: servicios profesionales (retención posible) o comercio/negocio. */
export type ActivityKind = "professional" | "business" | "unsure";
/** A quién factura en España. */
export type EsClientType = "businesses" | "individuals" | "both" | "unsure";
/** Parte de los ingresos que viene de empresas o autónomos en España. */
export type EsBusinessShare = "most" | "some" | "unsure";
/** Cuándo empezó: este año o los dos anteriores (7 %) o antes (15 %). */
export type ActivityStart = "recent" | "older" | "unsure";

export type QuizAnswers = {
  /** Divisas de cobro (multi-selección). Pregunta 1 del quiz. */
  currencies: Currency[];
  clients: ClientZone[];
  retention70: YesNo | null;
  /** Tipo de retención IRPF en factura (sustituye a la pregunta sí/no retention70). */
  irpfRate: IrpfRate | null;
  foreignExpenses: ForeignExpenses | null;
  rent: YesNo | null;
  staff: YesNo | null;
  crypto: YesNo | null;
  over50k: Over50k | null;
  activityKind: ActivityKind | null;
  esClientType: EsClientType | null;
  esBusinessShare: EsBusinessShare | null;
  activityStart: ActivityStart | null;
};

export const EMPTY_ANSWERS: QuizAnswers = {
  currencies: [],
  clients: [],
  retention70: null,
  irpfRate: null,
  foreignExpenses: null,
  rent: null,
  staff: null,
  crypto: null,
  over50k: null,
  activityKind: null,
  esClientType: null,
  esBusinessShare: null,
  activityStart: null,
};

const CURRENCIES: Currency[] = ["eur", "usd", "crypto"];

/**
 * Normaliza respuestas guardadas (incluidas las antiguas sin "currencies").
 * - Antiguas guardadas que ya habían contestado las preguntas cripto: se considera que cobran en cripto,
 *   para conservar sus respuestas y su plan.
 * - Si "crypto" no está entre las divisas, se ignoran las respuestas cripto.
 */
export function normalizeAnswers(raw: Partial<QuizAnswers> | null | undefined): QuizAnswers {
  const src = raw && typeof raw === "object" ? raw : {};
  const a: QuizAnswers = { ...EMPTY_ANSWERS, ...src };
  a.clients = Array.isArray(a.clients) ? a.clients.filter((z) => z === "ES" || z === "UE" || z === "NOUE") : [];
  if (!Array.isArray(src.currencies)) {
    const legacyCrypto = src.crypto != null || src.over50k != null;
    a.currencies = legacyCrypto ? ["crypto"] : [];
  } else {
    a.currencies = CURRENCIES.filter((cur) => src.currencies!.includes(cur));
  }
  // Compatibilidad: respuestas antiguas solo con retention70 sí/no.
  if (a.irpfRate !== "0" && a.irpfRate !== "7" && a.irpfRate !== "15") {
    a.irpfRate = a.retention70 === "yes" ? "15" : a.retention70 === "no" ? "0" : null;
  } else {
    a.retention70 = a.irpfRate === "0" ? "no" : "yes";
  }
  if (a.activityKind !== "professional" && a.activityKind !== "business" && a.activityKind !== "unsure") a.activityKind = null;
  if (!["businesses", "individuals", "both", "unsure"].includes(a.esClientType as string)) a.esClientType = null;
  if (!["most", "some", "unsure"].includes(a.esBusinessShare as string)) a.esBusinessShare = null;
  if (!["recent", "older", "unsure"].includes(a.activityStart as string)) a.activityStart = null;
  if (!a.currencies.includes("crypto")) {
    a.crypto = null;
    a.over50k = null;
  }
  return a;
}

/** ¿El usuario cobra (también) en cripto? Determina si se hacen las preguntas cripto. */
export function usesCrypto(a: QuizAnswers): boolean {
  return Array.isArray(a.currencies) && a.currencies.includes("crypto");
}

export type QuizStepId = "currencies" | "clients" | "retention70" | "activity" | "esClientType" | "esBusinessShare" | "activityStart" | "foreignExpenses" | "rent" | "staff" | "crypto" | "over50k";

const BASE_STEPS: QuizStepId[] = ["currencies", "clients", "activity", "esClientType", "esBusinessShare", "activityStart", "foreignExpenses", "rent", "staff"];
const CRYPTO_STEPS: QuizStepId[] = ["crypto", "over50k"];

/** Preguntas activas para este usuario: 6 sin cripto, 8 con cripto. */
/**
 * Quiz antiguo ya contestado con la pregunta de retención (sí/no o 0/7/15 %) y sin la nueva pregunta de actividad:
 * se conservan sus respuestas y su plan, sin pedirle las nuevas preguntas.
 */
export function usesLegacyIrpf(a: QuizAnswers): boolean {
  return a.activityKind == null && (a.irpfRate != null || a.retention70 != null);
}

function hasES(a: QuizAnswers): boolean {
  return Array.isArray(a.clients) && a.clients.includes("ES");
}
function hasForeign(a: QuizAnswers): boolean {
  return Array.isArray(a.clients) && (a.clients.includes("UE") || a.clients.includes("NOUE"));
}

/** ¿Hay que preguntar a quién factura en España? Solo si tiene clientes en España y no es una actividad de negocio. */
export function needsEsClientType(a: QuizAnswers): boolean {
  return hasES(a) && a.activityKind !== "business";
}
/** ¿Hay que preguntar qué parte viene de empresas españolas? Si mezcla empresas y particulares, o empresas españolas y clientes extranjeros. */
export function needsEsBusinessShare(a: QuizAnswers): boolean {
  if (!needsEsClientType(a)) return false;
  return a.esClientType === "both" || (a.esClientType === "businesses" && hasForeign(a));
}
/** ¿Hay que preguntar cuándo empezó? Solo si puede haber retención (7 % o 15 %). */
export function needsActivityStart(a: QuizAnswers): boolean {
  if (!needsEsClientType(a)) return false;
  if (a.esClientType === "businesses") return true;
  if (a.esClientType === "both") return a.esBusinessShare === "most" || a.esBusinessShare === "some";
  return false;
}

/** Preguntas activas para este usuario (algunas solo aparecen según respuestas anteriores). */
export function activeSteps(a: QuizAnswers): QuizStepId[] {
  const legacy = usesLegacyIrpf(a);
  const steps = BASE_STEPS.filter((id) => {
    if (id === "activity") return !legacy;
    if (id === "esClientType") return !legacy && needsEsClientType(a);
    if (id === "esBusinessShare") return !legacy && needsEsBusinessShare(a);
    if (id === "activityStart") return !legacy && needsActivityStart(a);
    return true;
  });
  return usesCrypto(a) ? [...steps, ...CRYPTO_STEPS] : steps;
}

/** Número máximo de preguntas (perfil cripto). */
export const QUIZ_STEPS = BASE_STEPS.length + CRYPTO_STEPS.length;

export function isStepIdAnswered(a: QuizAnswers, id: QuizStepId): boolean {
  switch (id) {
    case "currencies": return Array.isArray(a.currencies) && a.currencies.length > 0;
    case "clients": return a.clients.length > 0;
    case "retention70": return a.irpfRate !== null || a.retention70 !== null;
    case "activity": return a.activityKind != null;
    case "esClientType": return a.esClientType != null;
    case "esBusinessShare": return a.esBusinessShare != null;
    case "activityStart": return a.activityStart != null;
    case "foreignExpenses": return a.foreignExpenses !== null;
    case "rent": return a.rent !== null;
    case "staff": return a.staff !== null;
    case "crypto": return a.crypto !== null;
    case "over50k": return a.over50k !== null;
    default: return false;
  }
}

/** Compatibilidad: step = índice dentro de las preguntas activas. */
export function isStepAnswered(a: QuizAnswers, step: number): boolean {
  const id = activeSteps(a)[step];
  return id ? isStepIdAnswered(a, id) : false;
}

export function isQuizComplete(a: QuizAnswers): boolean {
  return activeSteps(a).every((id) => isStepIdAnswered(a, id));
}

export type ModeloId = "303" | "130" | "349" | "111" | "115" | "390" | "100" | "721" | "180" | "190";
export type ModeloStatus = "obligatorio" | "revisar";

export type ModeloResult = {
  id: ModeloId;
  period: "trimestral" | "anual";
  status: ModeloStatus;
  /** Claves de explicación (traducidas en la UI). */
  reasons: string[];
  /** Casillas habituales (solo las de la guía /ayuda). */
  casillas: string[];
  link: string;
};

export const MODELO_LINKS: Record<ModeloId, string> = {
  "303": "https://sede.agenciatributaria.gob.es/Sede/iva/pre-303.html",
  "130": "https://sede.agenciatributaria.gob.es/Sede/procedimientoini/G601.shtml",
  "349": "https://sede.agenciatributaria.gob.es/Sede/procedimientos/GI28.shtml",
  "111": "https://sede.agenciatributaria.gob.es/Sede/procedimientoini/GH01.shtml",
  "115": "https://sede.agenciatributaria.gob.es/Sede/procedimientos/GH02.shtml",
  "390": "https://sede.agenciatributaria.gob.es/Sede/procedimientos/G412.shtml",
  "100": "https://sede.agenciatributaria.gob.es/Sede/Renta.html",
  "721": "https://sede.agenciatributaria.gob.es/Sede/procedimientos/GI55.shtml",
  "180": "https://sede.agenciatributaria.gob.es/Sede/procedimientos/GI00.shtml",
  "190": "https://sede.agenciatributaria.gob.es/Sede/procedimientoini/GI10.shtml",
};

export type QuizPlan = {
  trimestrales: ModeloResult[];
  anuales: ModeloResult[];
  /** Notas generales (claves). */
  notes: string[];
  /** IRPF en factura y Modelo 130 deducidos. */
  irpf: IrpfDeduction;
};

export function computePlan(a: QuizAnswers): QuizPlan {
  const trimestrales: ModeloResult[] = [];
  const anuales: ModeloResult[] = [];
  const notes: string[] = [];

  const hasES = a.clients.includes("ES");
  const hasEU = a.clients.includes("UE");
  const hasNoEU = a.clients.includes("NOUE");
  const expUE = a.foreignExpenses === "ue" || a.foreignExpenses === "both";
  const expNoUE = a.foreignExpenses === "noue" || a.foreignExpenses === "both";

  // 303 — IVA: lo presenta todo autónomo que hace operaciones sujetas o no sujetas por localización,
  // salvo actividades exentas (sanidad, enseñanza…).
  const r303 = ["303_base"];
  const c303: string[] = [];
  if (hasNoEU) { r303.push("303_noue_clients"); c303.push("120"); }
  if (hasEU) { r303.push("303_eu_clients"); c303.push("59"); }
  if (hasES) { r303.push("303_es_clients"); c303.push("07-09"); }
  if (expUE) { r303.push("303_eu_expenses"); c303.push("10-11", "36-37"); }
  if (expNoUE) { r303.push("303_noue_expenses"); c303.push("12-13", "28-29"); }
  if (!expUE && !expNoUE && a.foreignExpenses === "none") c303.push("28-29");
  trimestrales.push({ id: "303", period: "trimestral", status: "obligatorio", reasons: r303, casillas: c303, link: MODELO_LINKS["303"] });
  notes.push("303_exempt");

  // 130 — pago fraccionado IRPF, salvo si > 70 % de los ingresos llevan retención.
  const irpf = deduceIrpf(a);
  if (irpf.m130 === "revisar") {
    trimestrales.push({ id: "130", period: "trimestral", status: "revisar", reasons: ["130_exempt"], casillas: [], link: MODELO_LINKS["130"] });
  } else {
    trimestrales.push({ id: "130", period: "trimestral", status: "obligatorio", reasons: ["130_required"], casillas: ["01", "02", "03", "04", "05", "06", "07"], link: MODELO_LINKS["130"] });
  }

  // 349 — operaciones intracomunitarias: clientes UE B2B o proveedores UE.
  if (hasEU || expUE) {
    const reasons: string[] = [];
    if (hasEU) reasons.push("349_eu_clients");
    if (expUE) reasons.push("349_eu_expenses");
    trimestrales.push({ id: "349", period: "trimestral", status: "obligatorio", reasons, casillas: [], link: MODELO_LINKS["349"] });
    notes.push("349_roi");
  }

  if (a.staff === "yes") {
    trimestrales.push({ id: "111", period: "trimestral", status: "obligatorio", reasons: ["111_staff"], casillas: [], link: MODELO_LINKS["111"] });
  }
  if (a.rent === "yes") {
    trimestrales.push({ id: "115", period: "trimestral", status: "obligatorio", reasons: ["115_rent"], casillas: [], link: MODELO_LINKS["115"] });
  }

  // Anuales
  anuales.push({ id: "390", period: "anual", status: "obligatorio", reasons: ["390_base"], casillas: [], link: MODELO_LINKS["390"] });

  const crypto = usesCrypto(a);
  const r100 = ["100_activity"];
  if (crypto && a.crypto === "yes") r100.push("100_crypto");
  anuales.push({ id: "100", period: "anual", status: "obligatorio", reasons: r100, casillas: [], link: MODELO_LINKS["100"] });

  if (crypto && a.over50k === "yes") {
    anuales.push({ id: "721", period: "anual", status: "obligatorio", reasons: ["721_yes"], casillas: [], link: MODELO_LINKS["721"] });
  } else if (crypto && a.over50k === "unsure") {
    anuales.push({ id: "721", period: "anual", status: "revisar", reasons: ["721_unsure"], casillas: [], link: MODELO_LINKS["721"] });
  }
  if (Array.isArray(a.currencies) && a.currencies.includes("usd")) notes.push("fx_usd");

  if (a.rent === "yes") {
    anuales.push({ id: "180", period: "anual", status: "obligatorio", reasons: ["180_rent"], casillas: [], link: MODELO_LINKS["180"] });
  }
  if (a.staff === "yes") {
    anuales.push({ id: "190", period: "anual", status: "obligatorio", reasons: ["190_staff"], casillas: [], link: MODELO_LINKS["190"] });
  }

  return { trimestrales, anuales, notes, irpf };
}


// ---------------------------------------------------------------------------
// IRPF en factura y Modelo 130: se deduce de las respuestas (sin preguntar el tipo de retención)
// ---------------------------------------------------------------------------

export type IrpfDeduction = {
  /** Retención a aplicar en las facturas a empresas/autónomos en España. */
  rate: "0" | "7" | "15" | "7or15" | "unknown";
  /** Parte de ingresos con retención. */
  withheld: "none" | "most" | "some" | "unknown";
  m130: ModeloStatus;
  /** Clave del texto explicativo (traducido en irpfExplain). */
  key: string;
  legacy: boolean;
};

export function deduceIrpf(a: QuizAnswers): IrpfDeduction {
  if (usesLegacyIrpf(a)) {
    const withheld = a.irpfRate ? a.irpfRate === "7" || a.irpfRate === "15" : a.retention70 === "yes";
    return withheld
      ? { rate: a.irpfRate === "7" ? "7" : "15", withheld: "unknown", m130: "revisar", key: "legacy_withheld", legacy: true }
      : { rate: "0", withheld: "none", m130: "obligatorio", key: "legacy_none", legacy: true };
  }
  const cautious: IrpfDeduction = { rate: "unknown", withheld: "unknown", m130: "obligatorio", key: "unsure", legacy: false };
  if (a.activityKind === "business") return { rate: "0", withheld: "none", m130: "obligatorio", key: "business", legacy: false };
  if (a.activityKind !== "professional") return cautious;
  if (!hasES(a)) return { rate: "0", withheld: "none", m130: "obligatorio", key: "foreign", legacy: false };
  if (a.esClientType === "individuals") return { rate: "0", withheld: "none", m130: "obligatorio", key: "individuals", legacy: false };
  if (a.esClientType !== "businesses" && a.esClientType !== "both") return cautious;

  let share: EsBusinessShare;
  if (a.esClientType === "businesses" && !hasForeign(a)) share = "most";
  else share = a.esBusinessShare ?? "unsure";
  if (share === "unsure") return { ...cautious, key: "share_unsure" };

  const start = a.activityStart;
  const rate: IrpfDeduction["rate"] = start === "recent" ? "7" : start === "older" ? "15" : "7or15";
  const suffix = rate === "7or15" ? "unknown" : rate;
  if (share === "most") return { rate, withheld: "most", m130: "revisar", key: `most_${suffix}`, legacy: false };
  return { rate, withheld: "some", m130: "obligatorio", key: `some_${suffix}`, legacy: false };
}

type IrpfCopy = Record<string, string>;
const IRPF_EXPLAIN: Record<"es" | "fr", IrpfCopy> = {
  es: {
    business: "Como tu actividad es un comercio, la hostelería u otro negocio, tus facturas van sin retención de IRPF y adelantas el impuesto cada trimestre con el Modelo 130 (20 % del beneficio).",
    foreign: "Como tus clientes están fuera de España, tus facturas van sin retención de IRPF y adelantas el impuesto cada trimestre con el Modelo 130 (20 % del beneficio).",
    individuals: "Como en España solo facturas a particulares, tus facturas van sin retención de IRPF y adelantas el impuesto cada trimestre con el Modelo 130 (20 % del beneficio).",
    most_7: "Como casi todos tus ingresos vienen de empresas o autónomos en España y empezaste hace poco, esas facturas llevan una retención de IRPF del 7 %. Como esa retención ya adelanta tu impuesto, normalmente no tienes que presentar el Modelo 130.",
    most_15: "Como casi todos tus ingresos vienen de empresas o autónomos en España, esas facturas llevan una retención de IRPF del 15 %. Como esa retención ya adelanta tu impuesto, normalmente no tienes que presentar el Modelo 130.",
    most_unknown: "Como casi todos tus ingresos vienen de empresas o autónomos en España, esas facturas llevan retención de IRPF: 7 % si empezaste este año o en los dos anteriores, 15 % si empezaste antes. Normalmente no tienes que presentar el Modelo 130.",
    some_7: "Las facturas a empresas o autónomos en España llevan una retención de IRPF del 7 %; las de particulares o clientes extranjeros van sin retención. Como menos del 70 % de tus ingresos llevan retención, también presentas el Modelo 130 cada trimestre.",
    some_15: "Las facturas a empresas o autónomos en España llevan una retención de IRPF del 15 %; las de particulares o clientes extranjeros van sin retención. Como menos del 70 % de tus ingresos llevan retención, también presentas el Modelo 130 cada trimestre.",
    some_unknown: "Las facturas a empresas o autónomos en España llevan retención de IRPF (7 % si empezaste hace poco, 15 % si no); las de particulares o clientes extranjeros van sin retención. Como menos del 70 % de tus ingresos llevan retención, también presentas el Modelo 130 cada trimestre.",
    share_unsure: "Las facturas a empresas o autónomos en España suelen llevar retención de IRPF (7 % o 15 %), pero no sabemos qué parte de tus ingresos representan. Por prudencia, cuenta con presentar el Modelo 130 cada trimestre.",
    unsure: "Con tus respuestas no podemos saberlo con seguridad. Si ofreces servicios profesionales a empresas o autónomos en España, esas facturas suelen llevar retención de IRPF (7 % o 15 %); si no, van sin retención. Por prudencia, cuenta con presentar el Modelo 130 cada trimestre.",
    legacy_none: "Según tus respuestas anteriores, tus facturas van sin retención de IRPF y presentas el Modelo 130 cada trimestre. Puedes repetir el quiz para que lo calculemos con preguntas más sencillas.",
    legacy_withheld: "Según tus respuestas anteriores, tus facturas llevan retención de IRPF. Si al menos el 70 % de tus ingresos llevaron retención, normalmente no presentas el Modelo 130. Puedes repetir el quiz para que lo calculemos con preguntas más sencillas.",
  },
  fr: {
    business: "Comme ton activité est un commerce, la restauration ou un autre négoce, tes factures sont sans retenue IRPF et tu avances l'impôt chaque trimestre avec le Modelo 130 (20 % du bénéfice).",
    foreign: "Comme tes clients sont hors d'Espagne, tes factures sont sans retenue IRPF et tu avances l'impôt chaque trimestre avec le Modelo 130 (20 % du bénéfice).",
    individuals: "Comme en Espagne tu ne factures qu'à des particuliers, tes factures sont sans retenue IRPF et tu avances l'impôt chaque trimestre avec le Modelo 130 (20 % du bénéfice).",
    most_7: "Comme presque tous tes revenus viennent d'entreprises ou d'autónomos en Espagne et que tu as commencé récemment, ces factures ont une retenue IRPF de 7 %. Comme cette retenue avance déjà ton impôt, tu n'as en général pas à déposer le Modelo 130.",
    most_15: "Comme presque tous tes revenus viennent d'entreprises ou d'autónomos en Espagne, ces factures ont une retenue IRPF de 15 %. Comme cette retenue avance déjà ton impôt, tu n'as en général pas à déposer le Modelo 130.",
    most_unknown: "Comme presque tous tes revenus viennent d'entreprises ou d'autónomos en Espagne, ces factures ont une retenue IRPF : 7 % si tu as commencé cette année ou l'une des deux précédentes, 15 % avant. Tu n'as en général pas à déposer le Modelo 130.",
    some_7: "Les factures aux entreprises ou autónomos en Espagne ont une retenue IRPF de 7 % ; celles des particuliers ou clients étrangers sont sans retenue. Comme moins de 70 % de tes revenus ont une retenue, tu déposes aussi le Modelo 130 chaque trimestre.",
    some_15: "Les factures aux entreprises ou autónomos en Espagne ont une retenue IRPF de 15 % ; celles des particuliers ou clients étrangers sont sans retenue. Comme moins de 70 % de tes revenus ont une retenue, tu déposes aussi le Modelo 130 chaque trimestre.",
    some_unknown: "Les factures aux entreprises ou autónomos en Espagne ont une retenue IRPF (7 % si tu as commencé récemment, 15 % sinon) ; celles des particuliers ou clients étrangers sont sans retenue. Comme moins de 70 % de tes revenus ont une retenue, tu déposes aussi le Modelo 130 chaque trimestre.",
    share_unsure: "Les factures aux entreprises ou autónomos en Espagne ont en général une retenue IRPF (7 % ou 15 %), mais on ne sait pas quelle part de tes revenus elles représentent. Par prudence, prévois de déposer le Modelo 130 chaque trimestre.",
    unsure: "Avec tes réponses, on ne peut pas le savoir avec certitude. Si tu fournis des services professionnels à des entreprises ou autónomos en Espagne, ces factures ont en général une retenue IRPF (7 % ou 15 %) ; sinon, elles sont sans retenue. Par prudence, prévois de déposer le Modelo 130 chaque trimestre.",
    legacy_none: "Selon tes réponses précédentes, tes factures sont sans retenue IRPF et tu déposes le Modelo 130 chaque trimestre. Tu peux refaire le quiz pour qu'on le calcule avec des questions plus simples.",
    legacy_withheld: "Selon tes réponses précédentes, tes factures ont une retenue IRPF. Si au moins 70 % de tes revenus ont eu une retenue, tu ne déposes en général pas le Modelo 130. Tu peux refaire le quiz pour qu'on le calcule avec des questions plus simples.",
  },
};

export function irpfExplanation(a: QuizAnswers, locale: "es" | "fr" = "es"): string {
  const d = deduceIrpf(a);
  return IRPF_EXPLAIN[locale][d.key] ?? IRPF_EXPLAIN[locale].unsure;
}

// ---------------------------------------------------------------------------
// Datos reales de la app
// ---------------------------------------------------------------------------

export function clientZone(c: Pick<Client, "countryCode" | "horsUE">): ClientZone {
  const code = (c.countryCode || "").toUpperCase();
  if (code === "ES") return "ES";
  const country = code ? countryByCode(code) : undefined;
  if (country) return country.horsUE ? "NOUE" : "UE";
  return c.horsUE ? "NOUE" : "UE";
}

export type AppSnapshot = {
  year: number;
  quarter: { q: 1 | 2 | 3 | 4; label: string; start: string; end: string };
  cobradoQuarter: number;
  cobradoYear: number;
  gastosQuarter: number;
  gastosYear: number;
  rcUeBaseQuarter: number;
  rcNoUeBaseQuarter: number;
  rcUeBaseYear: number;
  rcNoUeBaseYear: number;
  ivaDeducibleYear: number;
  m130: { ingresosYtd: number; gastosYtd: number; rendimientoYtd: number; cuota20: number } | null;
  crypto: { airdropEur: number; airdropCount: number; salesEur: number; salesCount: number; comprasCount: number; opsCount: number };
  detected: {
    clientsES: boolean;
    clientsEU: boolean;
    clientsNoEU: boolean;
    expensesEU: boolean;
    expensesNoEU: boolean;
    cryptoOps: boolean;
    cryptoPaid: boolean;
    eurPaid: boolean;
    usdPaid: boolean;
    irpfSharePct: number | null;
  };
  counts: { invoices: number; clients: number; expenses: number; cryptoOps: number };
};

export type AppData = {
  invoices: Invoice[];
  clients: Client[];
  expenses: Expense[];
  cryptoOps: CryptoOperation[];
};

/** Trimestre que se declara ahora: el anterior si estamos en su plazo, si no el actual. */
export function snapshotQuarter(todayIso: string, locale: "es" | "fr" = "es"): Quarter {
  const y = Number(todayIso.slice(0, 4));
  const m = Number(todayIso.slice(5, 7));
  const q = (Math.floor((m - 1) / 3) + 1) as 1 | 2 | 3 | 4;
  const cur = quarterByIndex(y, q, locale);
  // Durante el plazo de presentación del trimestre anterior (mismo mes de inicio que windowStart del anterior)
  const prev = q === 1 ? quarterByIndex(y - 1, 4, locale) : quarterByIndex(y, (q - 1) as 1 | 2 | 3 | 4, locale);
  if (todayIso >= prev.windowStart && todayIso <= prev.windowEnd) return prev;
  return cur;
}

export function buildSnapshot(data: AppData, todayIso: string, locale: "es" | "fr" = "es"): AppSnapshot {
  const qq = snapshotQuarter(todayIso, locale);
  const year = qq.year;
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;

  const cobradas = data.invoices.filter((i) => i.status === "cobrada" && !!i.cobroDate);
  const cobradoQuarter = round2(cobradas.filter((i) => inQuarterByCobro(i, qq)).reduce((s, i) => s + cobradoEur(i), 0));
  const yearCob = cobradas.filter((i) => i.cobroDate >= yearStart && i.cobroDate <= yearEnd);
  const cobradoYear = round2(yearCob.reduce((s, i) => s + cobradoEur(i), 0));

  const expYear = data.expenses.filter((e) => !!e.date && e.date >= yearStart && e.date <= yearEnd);
  const expQuarter = expYear.filter((e) => e.date >= qq.start && e.date <= qq.end);
  const gastosQuarter = sumExpenses(expQuarter).deductible;
  const gastosYearSums = sumExpenses(expYear);
  const rcQ = reverseChargeSummary(expQuarter);
  const rcY = reverseChargeSummary(expYear);

  // 130 acumulado hasta el final del trimestre
  const m130Ingresos = round2(cobradas.filter((i) => i.cobroDate >= yearStart && i.cobroDate <= qq.end).reduce((s, i) => s + cobradoEur(i), 0));
  const m130Gastos = sumExpenses(data.expenses.filter((e) => !!e.date && e.date >= yearStart && e.date <= qq.end)).deductible;
  const rend = round2(m130Ingresos - m130Gastos);

  const ops = data.cryptoOps.filter((o) => (o.date || "").slice(0, 4) === String(year));
  const crypto = {
    airdropEur: round2(ops.filter((o) => o.type === "airdrop").reduce((s, o) => s + (o.eurValue || 0), 0)),
    airdropCount: ops.filter((o) => o.type === "airdrop").length,
    salesEur: round2(ops.filter((o) => o.type === "venta" || o.type === "swap").reduce((s, o) => s + (o.eurValue || 0), 0)),
    salesCount: ops.filter((o) => o.type === "venta" || o.type === "swap").length,
    comprasCount: ops.filter((o) => o.type === "compra").length,
    opsCount: ops.length,
  };

  // Clientes: los que tienen facturas emitidas/cobradas este año; si no hay, todos los clientes.
  const usedIds = new Set(data.invoices.filter((i) => i.status !== "brouillon" && (i.issueDate || "").slice(0, 4) === String(year)).map((i) => i.clientId));
  const clientsUsed = usedIds.size ? data.clients.filter((c) => usedIds.has(c.id)) : data.clients;
  const zones = new Set(clientsUsed.map(clientZone));

  // Retención IRPF: parte de la base facturada este año con retención > 0
  const issuedYear = data.invoices.filter((i) => i.status !== "brouillon" && (i.issueDate || "").slice(0, 4) === String(year));
  const baseAll = issuedYear.reduce((s, i) => s + invoiceBase(i.items), 0);
  const baseRet = issuedYear.filter((i) => (i.irpfRate || 0) > 0).reduce((s, i) => s + invoiceBase(i.items), 0);
  const irpfSharePct = baseAll > 0 ? Math.round((baseRet / baseAll) * 100) : null;

  const foreignExp = (origin: "UE" | "NOUE") =>
    expYear.some((e) => e.paisProveedor === origin);

  return {
    year,
    quarter: { q: qq.q, label: qq.label, start: qq.start, end: qq.end },
    cobradoQuarter,
    cobradoYear,
    gastosQuarter,
    gastosYear: gastosYearSums.deductible,
    rcUeBaseQuarter: rcQ.ueBase,
    rcNoUeBaseQuarter: rcQ.noUeBase,
    rcUeBaseYear: rcY.ueBase,
    rcNoUeBaseYear: rcY.noUeBase,
    ivaDeducibleYear: gastosYearSums.ivaDeductible,
    m130: { ingresosYtd: m130Ingresos, gastosYtd: m130Gastos, rendimientoYtd: rend, cuota20: round2(Math.max(0, rend * 0.2)) },
    crypto,
    detected: {
      clientsES: zones.has("ES"),
      clientsEU: zones.has("UE"),
      clientsNoEU: zones.has("NOUE"),
      expensesEU: foreignExp("UE"),
      expensesNoEU: foreignExp("NOUE"),
      cryptoOps: ops.length > 0,
      ...paidCurrencies(data.invoices),
      irpfSharePct,
    },
    counts: { invoices: data.invoices.length, clients: data.clients.length, expenses: data.expenses.length, cryptoOps: data.cryptoOps.length },
  };
}

/** Sugerencias de respuesta a partir de los datos de la app (null = sin sugerencia). */
export function suggestAnswers(s: AppSnapshot): Partial<QuizAnswers> {
  const out: Partial<QuizAnswers> = {};
  // Divisas: cripto si hay operaciones cripto o facturas cobradas en cripto; si no, EUR por defecto.
  const paidCrypto = s.detected.cryptoPaid;
  const paidUsd = s.detected.usdPaid;
  const cur: Currency[] = [];
  if (s.detected.cryptoOps || paidCrypto) cur.push("crypto");
  if (paidUsd) cur.unshift("usd");
  if (!cur.length || s.detected.eurPaid) cur.unshift("eur");
  out.currencies = cur;
  const zones: ClientZone[] = [];
  if (s.detected.clientsES) zones.push("ES");
  if (s.detected.clientsEU) zones.push("UE");
  if (s.detected.clientsNoEU) zones.push("NOUE");
  if (zones.length) out.clients = zones;
  if (s.detected.irpfSharePct !== null) out.retention70 = s.detected.irpfSharePct > 70 ? "yes" : "no";
  if (s.counts.expenses > 0) {
    const { expensesEU: eu, expensesNoEU: noue } = s.detected;
    out.foreignExpenses = eu && noue ? "both" : eu ? "ue" : noue ? "noue" : "none";
  }
  if (s.detected.cryptoOps) out.crypto = "yes";
  return out;
}

/** Divisas de cobro detectadas en las facturas cobradas (asset del pago). */
function paidCurrencies(invoices: Invoice[]): { cryptoPaid: boolean; eurPaid: boolean; usdPaid: boolean } {
  const assets = invoices
    .filter((i) => i.status === "cobrada" && i.payment?.asset)
    .map((i) => (i.payment?.asset || "").trim().toUpperCase());
  return {
    cryptoPaid: assets.some((x) => x !== "EUR" && x !== "USD" && x !== "GBP" && x !== "CHF"),
    eurPaid: assets.includes("EUR"),
    usdPaid: assets.includes("USD"),
  };
}
