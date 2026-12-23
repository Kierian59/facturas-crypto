import type { Locale } from "./i18n";

/**
 * Pays européens où l'émetteur peut être établi : UE-27 + Royaume-Uni, Suisse, Norvège, Islande.
 * vat : taux normal de TVA / VAT du pays (indicatif, 2026).
 * taxId : libellé local du numéro fiscal affiché sur la facture.
 */
export type IssuerCountry = {
  code: string;
  vat: number;
  taxId: string;
  eu: boolean;
  /** Membre de l'EEE (Norvège, Islande, Liechtenstein) : hors UE mais règles proches. */
  eea?: boolean;
};

const EU27 = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE",
];

export const ISSUER_COUNTRIES: IssuerCountry[] = [
  { code: "AT", vat: 20, taxId: "UID-Nr. / Steuernummer", eu: true },
  { code: "BE", vat: 21, taxId: "TVA / BTW", eu: true },
  { code: "BG", vat: 20, taxId: "ДДС / VAT", eu: true },
  { code: "HR", vat: 25, taxId: "OIB / PDV ID", eu: true },
  { code: "CY", vat: 19, taxId: "VAT", eu: true },
  { code: "CZ", vat: 21, taxId: "DIČ", eu: true },
  { code: "DK", vat: 25, taxId: "CVR", eu: true },
  { code: "EE", vat: 24, taxId: "KMKR", eu: true },
  { code: "FI", vat: 25.5, taxId: "ALV-numero / Y-tunnus", eu: true },
  { code: "FR", vat: 20, taxId: "SIRET / TVA", eu: true },
  { code: "DE", vat: 19, taxId: "Steuernummer / USt-IdNr.", eu: true },
  { code: "GR", vat: 24, taxId: "ΑΦΜ", eu: true },
  { code: "HU", vat: 27, taxId: "Adószám", eu: true },
  { code: "IE", vat: 23, taxId: "VAT", eu: true },
  { code: "IT", vat: 22, taxId: "P.IVA", eu: true },
  { code: "LV", vat: 21, taxId: "PVN reģ. Nr.", eu: true },
  { code: "LT", vat: 21, taxId: "PVM kodas", eu: true },
  { code: "LU", vat: 17, taxId: "TVA", eu: true },
  { code: "MT", vat: 18, taxId: "VAT", eu: true },
  { code: "NL", vat: 21, taxId: "BTW", eu: true },
  { code: "PL", vat: 23, taxId: "NIP", eu: true },
  { code: "PT", vat: 23, taxId: "NIF", eu: true },
  { code: "RO", vat: 21, taxId: "CUI / CIF", eu: true },
  { code: "SK", vat: 23, taxId: "IČ DPH", eu: true },
  { code: "SI", vat: 22, taxId: "ID za DDV / davčna št.", eu: true },
  { code: "ES", vat: 21, taxId: "NIF / NIE", eu: true },
  { code: "SE", vat: 25, taxId: "Momsregistreringsnummer / Org.nr", eu: true },
  { code: "GB", vat: 20, taxId: "UTR / VAT", eu: false },
  { code: "CH", vat: 8.1, taxId: "UID / MWST / TVA", eu: false },
  { code: "NO", vat: 25, taxId: "Org.nr / MVA", eu: false, eea: true },
  { code: "IS", vat: 24, taxId: "VSK-númer / Kennitala", eu: false, eea: true },
];

export function issuerCountry(code: string | undefined | null): IssuerCountry {
  const c = (code ?? "ES").toUpperCase();
  return ISSUER_COUNTRIES.find((x) => x.code === c) ?? { code: c, vat: 0, taxId: "Tax ID / VAT", eu: EU27.includes(c) };
}

export function isSpainIssuer(settings: { countryCode?: string | null } | undefined | null): boolean {
  const c = (settings?.countryCode ?? "ES").toUpperCase();
  return !c || c === "ES";
}

export function isEuCountry(code: string | undefined | null): boolean {
  return EU27.includes((code ?? "").toUpperCase());
}

const TAG: Record<string, string> = { en: "en-GB", fr: "fr-FR", es: "es-ES" };

export function issuerCountryName(code: string, locale: Locale): string {
  try {
    return new Intl.DisplayNames([TAG[locale] ?? "en-GB"], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

/** Liste triée par nom localisé, l'Espagne en premier. */
export function sortedIssuerCountries(locale: Locale): IssuerCountry[] {
  const rest = ISSUER_COUNTRIES.filter((c) => c.code !== "ES").sort((a, b) =>
    issuerCountryName(a.code, locale).localeCompare(issuerCountryName(b.code, locale), TAG[locale]),
  );
  return [ISSUER_COUNTRIES.find((c) => c.code === "ES")!, ...rest];
}

export function taxIdLabel(code: string | undefined | null): string {
  return issuerCountry(code).taxId;
}
