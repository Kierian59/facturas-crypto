import { DEFAULT_ACTIVITY, type Locale } from "./i18n";
import type { ExpenseDocCheck } from "./expense-doc-check";

export type InvoiceStatus = "brouillon" | "emise" | "cobrada";

export type Wallet = {
  id: string;
  label: string;
  asset: string;
  network: string;
  address: string;
};

export type Settings = {
  onboarded: boolean;
  locale: Locale;
  /** Pays de l'émetteur (ISO). "ES" par défaut : facture autónomo espagnole inchangée. */
  countryCode: string;
  nombre: string;
  nif: string;
  direccion: string;
  ciudad: string;
  cp: string;
  email: string;
  activity: string;
  defaultAsset: string;
  wallets: Wallet[];
  seriesPrefix: string;
  nextSeq: number;
};

export type Client = {
  id: string;
  brand: string;
  country: string;
  countryCode: string;
  address: string;
  taxId: string;
  companyRegNo?: string;
  email: string;
  notes: string;
  horsUE: boolean;
  createdAt: string;
};

export type LineItem = {
  id: string;
  description: string;
  quantity: number;
  unitPriceEur: number;
};

export type CryptoPayment = {
  asset: string;
  amount: number;
  eurEquivalent: number;
  rate: number;
  rateDate: string;
  rateSource: string;
  txHash: string;
  network: string;
  walletId: string;
  walletAddress: string;
};

export type ProofFileRef = {
  id: string;
  name: string;
  mime: string;
  size: number;
};

/** Justificatif de paiement crypto (toutes les valeurs sont optionnelles ; montants en texte pour garder les décimales exactes). */
export type CryptoProof = {
  txHash: string;
  network: string;
  toWallet: string;
  fromWallet: string;
  amount: string;
  asset: string;
  /** datetime-local « AAAA-MM-JJTHH:mm » (heure locale de l'utilisateur) */
  receivedAt: string;
  receivedTz: string;
  txFile: ProofFileRef | null;
  rateSource: string;
  rate: string;
  rateDate: string;
  rateUrl: string;
  rateFile: ProofFileRef | null;
  updatedAt: string;
};

export type Invoice = {
  id: string;
  number: string | null;
  status: InvoiceStatus;
  clientId: string;
  issueDate: string;
  serviceDate: string;
  dueDate: string;
  cobroDate: string;
  items: LineItem[];
  notes: string;
  irpfRate: number;
  /** Taux de TVA (%) choisi — émetteurs hors Espagne uniquement. null/absent = taux par défaut. */
  vatRate?: number | null;
  payment: CryptoPayment | null;
  cryptoProof?: CryptoProof | null;
  huella: string;
  /** "import" = factura déjà émise ailleurs et importée (garde son numéro d'origine). Absent/"" = créée dans l'app. */
  source?: string;
  /** Fichier d'origine d'une factura importée. */
  importFile?: ProofFileRef | null;
  createdAt: string;
  updatedAt: string;
};

export type IvaRate = "21" | "10" | "4" | "0" | "exento";

export const EXPENSE_CATEGORIES = [
  "software", "equipos", "telefono", "cuota_autonomo", "gestoria", "publicidad",
  "formacion", "comisiones", "suministros", "viajes", "otros",
] as const;
export const SUPPLIER_ORIGINS = ["ES", "UE", "NOUE"] as const;
export type SupplierOrigin = (typeof SUPPLIER_ORIGINS)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

/** Gasto deducible (factura recibida de un proveedor). Montants en EUR. */
export type Expense = {
  id: string;
  date: string;
  supplier: string;
  supplierNif: string;
  invoiceNo: string;
  concept: string;
  category: ExpenseCategory;
  base: number;
  ivaRate: IvaRate;
  ivaAmount: number;
  total: number;
  /** % de afectación a la actividad (100 = totalmente profesional). */
  affectPct: number;
  ivaDeductible: boolean;
  /** Inversión del sujeto pasivo (autoliquidación) : factura extranjera sin IVA, el cliente autoliquida. */
  inversionSujetoPasivo?: boolean;
  /** Origen del proveedor : ES, UE (intracomunitario) o NOUE (fuera UE, p. ej. UK/US). */
  paisProveedor?: SupplierOrigin;
  /** Tipo IVA de autoliquidación (%, por defecto 21). */
  rcRate?: number;
  file: ProofFileRef | null;
  notes: string;
  /** Ultimo intento de lectura automatica ("" = nunca). Si no esta vacio, el gasto ya no cuenta como pendiente de leer. */
  readAttempt?: string;
  /** Datos del documento leídos por IA (origen de los avisos sobre la deducción del IVA). */
  docCheck?: ExpenseDocCheck | null;
  createdAt: string;
  updatedAt: string;
};

export const CRYPTO_OP_TYPES = ["airdrop", "compra", "venta", "swap"] as const;
export type CryptoOpType = (typeof CRYPTO_OP_TYPES)[number];

/** Operación cripto personal (trading / airdrops) para la Renta (Modelo 100). Separada de la actividad de autónomo. */
export type CryptoOperation = {
  id: string;
  /** "YYYY-MM-DD" o "YYYY-MM-DDTHH:mm" (hora opcional). */
  date: string;
  type: CryptoOpType;
  token: string;
  quantity: number;
  /** Valor en EUR en el momento de la operación. */
  eurValue: number;
  feesEur: number;
  /** Exchange o wallet. */
  platform: string;
  txHash: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type Database = {
  version: 2;
  settings: Settings;
  clients: Client[];
  invoices: Invoice[];
  /** Absent dans les anciens exports / anciens onglets : traité comme « non fourni ». */
  expenses?: Expense[];
  /** Operaciones cripto personales (Renta). Absent = « non fourni » (ne rien effacer). */
  cryptoOps?: CryptoOperation[];
};

export const CRYPTO_ASSETS = [
  "USDT",
  "USDC",
  "EURC",
  "BTC",
  "ETH",
  "SOL",
] as const;

export const NETWORKS: Record<string, string[]> = {
  USDT: ["TRC20", "ERC20", "BEP20", "Solana", "Autre"],
  USDC: ["ERC20", "Solana", "Base", "Autre"],
  EURC: ["ERC20", "Solana", "Autre"],
  BTC: ["Bitcoin", "Lightning", "Autre"],
  ETH: ["Ethereum", "Autre"],
  SOL: ["Solana", "Autre"],
};

/** Toutes les réseaux connus (proposés pour une crypto saisie librement, ex. PEPE, un token maison…). */
export const ALL_NETWORKS: string[] = [
  ...new Set(Object.values(NETWORKS).flat().filter((n) => n !== "Autre")),
  "Autre",
];

/** Crypto saisie librement : on nettoie seulement les espaces (SOL, PEPE, « mon token »… tout est accepté). */
export function cleanAsset(asset: string): string {
  return asset.trim().replace(/\s+/g, " ");
}

/** Réseaux proposés pour une crypto (insensible à la casse) ; la valeur courante est toujours conservée. */
export function networksFor(asset: string, current?: string): string[] {
  const list = NETWORKS[cleanAsset(asset).toUpperCase()] ?? ALL_NETWORKS;
  return current && !list.includes(current) ? [current, ...list] : list;
}

export function emptySettings(): Settings {
  const year = new Date().getFullYear();
  return {
    onboarded: false,
    locale: "es",
    countryCode: "ES",
    nombre: "",
    nif: "",
    direccion: "",
    ciudad: "",
    cp: "",
    email: "",
    activity: DEFAULT_ACTIVITY.es,
    defaultAsset: "USDT",
    wallets: [
      {
        id: "w-default",
        label: "USDT principal",
        asset: "USDT",
        network: "TRC20",
        address: "",
      },
    ],
    seriesPrefix: "F-" + year + "-",
    nextSeq: 1,
  };
}

export function emptyDatabase(): Database {
  return {
    version: 2,
    settings: emptySettings(),
    clients: [],
    invoices: [],
    expenses: [],
    cryptoOps: [],
  };
}
