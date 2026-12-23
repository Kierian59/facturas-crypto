"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Lang = "es" | "en" | "fr";
const LANGS: Lang[] = ["es", "en", "fr"];
const KEY = "facturas-crypto-landing-lang";

type Copy = {
  nav: { features: string; pricing: string; guide: string; faq: string; signIn: string; start: string };
  kicker: string;
  title: string;
  subtitle: string;
  cta: string;
  ctaSecondary: string;
  trialNote: string;
  quizBadge: string;
  quizBadgeCta: string;
  featuresTitle: string;
  features: { title: string; body: string }[];
  guideKicker: string;
  guideTitle: string;
  guideBody: string;
  guideItems: string[];
  guideNote: string;
  pricingTitle: string;
  trial: string;
  trialBody: string;
  price: string;
  perMonth: string;
  cancel: string;
  included: string[];
  pricingCta: string;
  faqTitle: string;
  faq: { q: string; a: string }[];
  disclaimer: string;
  footer: string;
};

const COPY: Record<Lang, Copy> = {
  es: {
    nav: { features: "Funciones", pricing: "Precio", guide: "Guía Hacienda", faq: "Preguntas", signIn: "Entrar", start: "Empezar gratis" },
    kicker: "Para autónomos en España cobrados en crypto",
    title: "Tus facturas en euros, cobradas en crypto. Y sabes cómo declararlas.",
    subtitle:
      "Facturas Crypto crea tus facturas de autónomo en EUR con la crypto como forma de pago, guarda la prueba de cada cobro, lee tus facturas de gastos y te guía para declarar cada trimestre a Hacienda.",
    cta: "Probar 7 días gratis",
    ctaSecondary: "Ya tengo cuenta",
    trialNote: "7 días gratis · sin tarjeta · luego 8,99 €/mes",
    quizBadge: "Empieza con el quiz IA en 1 min: descubre qué modelos de Hacienda presentar",
    quizBadgeCta: "Empieza gratis con el quiz",
    featuresTitle: "Todo lo que necesita un autónomo cobrado en crypto",
    features: [
      { title: "Facturas de autónomo en EUR", body: "Factura en español con tus datos, NIF, la mención de IVA no sujeto (art. 69.Uno.1º Ley 37/1992), la valoración en euros de la crypto y el QR de cotejo AEAT." },
      { title: "Pruebas de pago crypto", body: "Guarda en cada factura el TX hash, las wallets, el importe exacto, la fecha y hora, la cotización USDC/EUR y capturas de la transacción." },
      { title: "Gastos leídos automáticamente", body: "Sube las facturas de tus proveedores en PDF o foto: la app lee proveedor, fecha, base, IVA y total, y calcula tus gastos deducibles." },
      { title: "303 y 130 por trimestre", body: "Resumen de lo cobrado por trimestre (por fecha de cobro), ingresos frente a gastos y estimación orientativa del modelo 303 y del modelo 130." },
      { title: "Trading y airdrops", body: "Registra tus operaciones personales de trading y airdrops, separadas de tu actividad, y expórtalas en CSV para tu Renta." },
      { title: "Quiz + Asistente IA de modelos Hacienda", body: "Responde 7 preguntas y descubre qué modelos trimestrales y anuales te tocan (303, 130, 349, 100, 721…), con plazos, casillas, tus cifras y un asistente IA para tus dudas." },
      { title: "Guía para declarar", body: "Guía paso a paso integrada: cómo declarar tus facturas emitidas y tus gastos en el 303 y el 130, y qué enviar a tu fiscalista." },
    ],
    guideKicker: "Guía integrada",
    guideTitle: "Cómo declarar tus facturas, paso a paso",
    guideBody:
      "Dentro de la app tienes una guía clara para preparar tus declaraciones trimestrales con los datos que ya tienes registrados.",
    guideItems: [
      "Modelo 303: dónde van tus ventas no sujetas a clientes fuera de la UE, tus ventas con IVA y los gastos con inversión del sujeto pasivo.",
      "Modelo 130: ingresos cobrados desde el 1 de enero, gastos deducibles y el cálculo del 20 %.",
      "El pack trimestral para tu fiscalista: PDF de las facturas cobradas, CSV de gastos y CSV anual de cripto.",
    ],
    guideNote: "La guía es información general, no asesoramiento fiscal.",
    pricingTitle: "Un precio simple",
    trial: "7 días gratis",
    trialBody: "Prueba todas las funciones durante 7 días. No pedimos tarjeta.",
    price: "8,99 €",
    perMonth: "/ mes",
    cancel: "Después, 8,99 € al mes. Cancela cuando quieras.",
    included: ["Facturas ilimitadas en EUR + crypto", "Pruebas de pago y gastos", "Resúmenes trimestrales 303 / 130", "Trading & airdrops con export CSV", "Guía para declarar a Hacienda", "Quiz + asistente IA de modelos Hacienda"],
    pricingCta: "Empezar mi prueba gratis",
    faqTitle: "Preguntas frecuentes",
    faq: [
      { q: "¿Necesito tarjeta para la prueba?", a: "No. Creas tu cuenta con Google y tienes 7 días gratis. Solo pagas si decides suscribirte." },
      { q: "¿La factura va en crypto?", a: "No. La factura se emite en euros; la crypto (USDT, USDC, SOL…) es la forma de pago, con su valor en euros en la fecha de cobro." },
      { q: "¿La app presenta mis impuestos?", a: "No. Te ayuda a ordenar tus datos y a entender qué declarar. La presentación la haces tú o tu fiscalista en la sede de la AEAT." },
      { q: "¿Puedo cancelar cuando quiera?", a: "Sí. Gestionas o cancelas tu suscripción desde la sección Suscripción de la app." },
      { q: "¿Mis datos son privados?", a: "Cada cuenta solo ve sus propios datos. Puedes exportar una copia JSON cuando quieras." },
    ],
    disclaimer: "Facturas Crypto es una herramienta de gestión. No es asesoramiento fiscal ni un sistema VERI*FACTU.",
    footer: "© 2026 Facturas Crypto",
  },
  en: {
    nav: { features: "Features", pricing: "Pricing", guide: "Tax guide", faq: "FAQ", signIn: "Sign in", start: "Start free" },
    kicker: "For self-employed professionals in Spain paid in crypto",
    title: "Invoices in euros, paid in crypto. And you know how to declare them.",
    subtitle:
      "Facturas Crypto creates your Spanish autónomo invoices in EUR with crypto as the payment method, stores proof of every payment, reads your expense invoices and guides you through your quarterly tax filings.",
    cta: "Try 7 days free",
    ctaSecondary: "I already have an account",
    trialNote: "7 days free · no card · then €8.99/month",
    quizBadge: "Start with the 1-minute AI quiz: find out which Hacienda tax forms to file",
    quizBadgeCta: "Start free with the quiz",
    featuresTitle: "Everything a crypto-paid autónomo needs",
    features: [
      { title: "Spanish autónomo invoices in EUR", body: "Spanish invoice with your details, NIF, the not-subject VAT note (art. 69.Uno.1º Ley 37/1992), the euro valuation of the crypto and the AEAT verification QR code." },
      { title: "Crypto payment proofs", body: "Keep the TX hash, wallets, exact amount, date and time, USDC/EUR rate and transaction screenshots with each invoice." },
      { title: "Expenses read automatically", body: "Upload supplier invoices as PDF or photo: the app reads supplier, date, base, VAT and total, and computes your deductible expenses." },
      { title: "Quarterly 303 and 130", body: "Summary of amounts collected per quarter (by payment date), income vs expenses and an indicative estimate of modelo 303 and modelo 130." },
      { title: "Trading and airdrops", body: "Record your personal trading and airdrop operations, separate from your business, and export them as CSV for your income tax return." },
      { title: "Hacienda tax-model quiz + AI assistant", body: "Answer 7 questions and find out which quarterly and annual modelos you need to file (303, 130, 349, 100, 721…), with deadlines, boxes, your figures and an AI assistant for your questions." },
      { title: "Declaration guide", body: "Built-in step-by-step guide: how to declare your issued invoices and expenses in the 303 and 130, and what to send your tax advisor." },
    ],
    guideKicker: "Built-in guide",
    guideTitle: "How to declare your invoices, step by step",
    guideBody: "Inside the app, a clear guide helps you prepare your quarterly filings with the data you already have.",
    guideItems: [
      "Modelo 303: where your not-subject sales to non-EU clients, your VAT sales and reverse-charge expenses go.",
      "Modelo 130: income collected since 1 January, deductible expenses and the 20% calculation.",
      "The quarterly pack for your tax advisor: PDFs of paid invoices, expenses CSV and yearly crypto CSV.",
    ],
    guideNote: "The guide is general information, not tax advice.",
    pricingTitle: "Simple pricing",
    trial: "7 days free",
    trialBody: "Try every feature for 7 days. No credit card required.",
    price: "€8.99",
    perMonth: "/ month",
    cancel: "Then €8.99 per month. Cancel anytime.",
    included: ["Unlimited EUR + crypto invoices", "Payment proofs and expenses", "Quarterly 303 / 130 summaries", "Trading & airdrops CSV export", "Guide to declaring to Hacienda", "Tax-model quiz + AI assistant"],
    pricingCta: "Start my free trial",
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "Do I need a card for the trial?", a: "No. Sign up with Google and get 7 days free. You only pay if you decide to subscribe." },
      { q: "Is the invoice in crypto?", a: "No. The invoice is issued in euros; crypto (USDT, USDC, SOL…) is the payment method, valued in euros on the payment date." },
      { q: "Does the app file my taxes?", a: "No. It helps you organise your data and understand what to declare. You or your tax advisor file on the AEAT website." },
      { q: "Can I cancel anytime?", a: "Yes. Manage or cancel your subscription from the Subscription section in the app." },
      { q: "Is my data private?", a: "Each account only sees its own data. You can export a JSON backup anytime." },
    ],
    disclaimer: "Facturas Crypto is a management tool. It is not tax advice and not a VERI*FACTU system.",
    footer: "© 2026 Facturas Crypto",
  },
  fr: {
    nav: { features: "Fonctions", pricing: "Tarif", guide: "Guide impôts", faq: "Questions", signIn: "Connexion", start: "Commencer gratuitement" },
    kicker: "Pour les autónomos en Espagne payés en crypto",
    title: "Tes factures en euros, payées en crypto. Et tu sais comment les déclarer.",
    subtitle:
      "Facturas Crypto crée tes factures d'autónomo en EUR avec la crypto comme moyen de paiement, garde la preuve de chaque paiement, lit tes factures de dépenses et te guide pour tes déclarations trimestrielles à Hacienda.",
    cta: "Essayer 7 jours gratuitement",
    ctaSecondary: "J'ai déjà un compte",
    trialNote: "7 jours gratuits · sans carte · puis 8,99 €/mois",
    quizBadge: "Commence par le quiz IA en 1 min : découvre quels modèles Hacienda remplir",
    quizBadgeCta: "Commence gratuitement avec le quiz",
    featuresTitle: "Tout ce qu'il faut à un autónomo payé en crypto",
    features: [
      { title: "Factures d'autónomo en EUR", body: "Facture en espagnol avec tes données, ton NIF, la mention de TVA non soumise (art. 69.Uno.1º Ley 37/1992), la valorisation en euros de la crypto et le QR de vérification AEAT." },
      { title: "Preuves de paiement crypto", body: "Garde sur chaque facture le hash TX, les wallets, le montant exact, la date et l'heure, le cours USDC/EUR et des captures de la transaction." },
      { title: "Dépenses lues automatiquement", body: "Dépose les factures de tes fournisseurs en PDF ou photo : l'app lit fournisseur, date, base, TVA et total, et calcule tes dépenses déductibles." },
      { title: "303 et 130 chaque trimestre", body: "Résumé des encaissements par trimestre (par date de paiement), recettes contre dépenses et estimation indicative des modèles 303 et 130." },
      { title: "Trading et airdrops", body: "Enregistre tes opérations personnelles de trading et d'airdrops, séparées de ton activité, et exporte-les en CSV pour ta déclaration de revenus." },
      { title: "Quiz + assistant IA des modèles Hacienda", body: "Réponds à 7 questions et découvre quels modèles trimestriels et annuels te concernent (303, 130, 349, 100, 721…), avec délais, cases, tes chiffres et un assistant IA pour tes questions." },
      { title: "Guide pour déclarer", body: "Guide pas à pas intégré : comment déclarer tes factures émises et tes dépenses dans le 303 et le 130, et quoi envoyer à ton fiscaliste." },
    ],
    guideKicker: "Guide intégré",
    guideTitle: "Comment déclarer tes factures, pas à pas",
    guideBody: "Dans l'app, un guide clair t'aide à préparer tes déclarations trimestrielles avec les données déjà enregistrées.",
    guideItems: [
      "Modèle 303 : où vont tes ventes non soumises à des clients hors UE, tes ventes avec TVA et les dépenses en autoliquidation.",
      "Modèle 130 : recettes encaissées depuis le 1er janvier, dépenses déductibles et calcul des 20 %.",
      "Le dossier trimestriel pour ton fiscaliste : PDF des factures encaissées, CSV des dépenses et CSV annuel crypto.",
    ],
    guideNote: "Le guide est une information générale, pas un conseil fiscal.",
    pricingTitle: "Un tarif simple",
    trial: "7 jours gratuits",
    trialBody: "Teste toutes les fonctions pendant 7 jours. Sans carte bancaire.",
    price: "8,99 €",
    perMonth: "/ mois",
    cancel: "Ensuite, 8,99 € par mois. Résiliable à tout moment.",
    included: ["Factures illimitées en EUR + crypto", "Preuves de paiement et dépenses", "Résumés trimestriels 303 / 130", "Trading & airdrops avec export CSV", "Guide pour déclarer à Hacienda", "Quiz + assistant IA des modèles Hacienda"],
    pricingCta: "Commencer mon essai gratuit",
    faqTitle: "Questions fréquentes",
    faq: [
      { q: "Faut-il une carte pour l'essai ?", a: "Non. Tu crées ton compte avec Google et tu as 7 jours gratuits. Tu ne paies que si tu décides de t'abonner." },
      { q: "La facture est-elle en crypto ?", a: "Non. La facture est émise en euros ; la crypto (USDT, USDC, SOL…) est le moyen de paiement, avec sa valeur en euros à la date du paiement." },
      { q: "L'app dépose-t-elle mes impôts ?", a: "Non. Elle t'aide à organiser tes données et à comprendre quoi déclarer. Le dépôt se fait par toi ou ton fiscaliste sur le site de l'AEAT." },
      { q: "Puis-je résilier quand je veux ?", a: "Oui. Tu gères ou résilies ton abonnement depuis la section Abonnement de l'app." },
      { q: "Mes données sont-elles privées ?", a: "Chaque compte ne voit que ses propres données. Tu peux exporter une sauvegarde JSON quand tu veux." },
    ],
    disclaimer: "Facturas Crypto est un outil de gestion. Ce n'est pas un conseil fiscal ni un système VERI*FACTU.",
    footer: "© 2026 Facturas Crypto",
  },
};

function LangSwitch({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="inline-flex overflow-hidden rounded-lg border border-line" role="group" aria-label="ES / EN / FR">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => onChange(l)}
          className={`px-2.5 py-1 text-xs font-medium uppercase tracking-wide ${lang === l ? "bg-olive text-[#f6f3ec]" : "text-ink-soft hover:bg-paper-2"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function Landing() {
  const [lang, setLang] = useState<Lang>("es");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved === "es" || saved === "en" || saved === "fr") setLang(saved);
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  function change(l: Lang) {
    setLang(l);
    try {
      window.localStorage.setItem(KEY, l);
    } catch {}
  }
  const c = COPY[lang];

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-5 md:px-8">
        <span className="stamp text-base">F</span>
        <span className="font-display text-xl">Facturas Crypto</span>
        <nav className="ml-auto hidden items-center gap-5 text-sm text-ink-soft md:flex">
          <a href="#funciones" className="hover:text-terracotta">{c.nav.features}</a>
          <a href="#guia" className="hover:text-terracotta">{c.nav.guide}</a>
          <a href="#precio" className="hover:text-terracotta">{c.nav.pricing}</a>
          <a href="#faq" className="hover:text-terracotta">{c.nav.faq}</a>
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-5">
          <LangSwitch lang={lang} onChange={change} />
          <Link href="/sign-in" className="hidden rounded-xl border border-line px-3 py-2 text-sm text-ink-soft hover:bg-card sm:inline-flex">
            {c.nav.signIn}
          </Link>
          <Link href="/sign-up" className="rounded-xl bg-terracotta px-3 py-2 text-sm font-medium text-[#fbf6ee] hover:bg-terracotta-deep">
            {c.nav.start}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 md:px-8">
        <section className="grid items-center gap-10 py-12 md:grid-cols-[1.15fr_0.85fr] md:py-20">
          <div>
            <Link
              href="/sign-up"
              className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-olive/30 bg-olive-mist px-3.5 py-1.5 text-xs font-medium text-olive hover:border-olive/60 sm:text-sm"
            >
              <span aria-hidden>✨</span>
              <span>{c.quizBadge} →</span>
            </Link>
            <p className="text-[11px] uppercase tracking-[0.2em] text-terracotta">{c.kicker}</p>
            <h1 className="mt-3 font-display text-4xl leading-[1.08] md:text-[3.4rem]">{c.title}</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft md:text-lg">{c.subtitle}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/sign-up" className="rounded-xl bg-terracotta px-5 py-3 text-sm font-medium text-[#fbf6ee] hover:bg-terracotta-deep">
                {c.quizBadgeCta}
              </Link>
              <Link href="/sign-in" className="rounded-xl border border-line px-5 py-3 text-sm text-ink-soft hover:bg-card">
                {c.ctaSecondary}
              </Link>
            </div>
            <p className="mt-3 text-xs text-muted">{c.trialNote}</p>
          </div>
          <div className="paper-card rotate-[0.6deg] rounded-2xl p-6 text-[12px] leading-snug text-black" style={{ fontFamily: "Helvetica, Arial, sans-serif" }} aria-hidden>
            <p className="text-center text-2xl font-bold tracking-wide">FACTURA</p>
            <div className="mt-1 text-right text-[11px] tabular">
              <p>F-2026-0007</p>
              <p>Fecha de emisión: 15/10/2026</p>
            </div>
            <div className="mt-4 grid grid-cols-2 border border-black">
              <div className="p-2.5">
                <p className="font-bold">EMISOR</p>
                <p className="mt-1 font-bold">Tu nombre</p>
                <p>NIF: 00000000X</p>
                <p>España</p>
              </div>
              <div className="border-l border-black p-2.5">
                <p className="font-bold">CLIENTE</p>
                <p className="mt-1 font-bold">Brand Ltd.</p>
                <p>London</p>
                <p>United Kingdom</p>
              </div>
            </div>
            <div className="mt-4 flex justify-between border-b border-black pb-1 font-bold">
              <span>Descripción del servicio</span>
              <span>Importe</span>
            </div>
            <div className="mt-2 flex justify-between">
              <span>3 publicaciones en X</span>
              <span className="tabular">450,00 €</span>
            </div>
            <div className="mt-3 space-y-0.5 border-t border-black pt-2">
              <div className="flex justify-between"><span>Base imponible</span><span className="tabular">450,00 €</span></div>
              <div className="flex justify-between"><span>IVA</span><span className="tabular">0,00 €</span></div>
              <div className="flex justify-between font-bold"><span>TOTAL</span><span className="tabular">450,00 €</span></div>
            </div>
            <p className="mt-3 text-[9px] leading-relaxed">
              IVA: Operación no sujeta al IVA español conforme al artículo 69.Uno.1º de la Ley 37/1992 del IVA.
            </p>
            <p className="mt-1 text-[9px]">Forma de pago: Activos digitales (USDC).</p>
            <div className="mt-3 flex items-end gap-2">
              <div className="grid h-12 w-12 grid-cols-4 gap-0.5 border border-black p-1">
                {Array.from({ length: 16 }).map((_, i) => (
                  <span key={i} className={[0, 1, 3, 4, 6, 9, 10, 12, 15, 7].includes(i) ? "bg-black" : "bg-white"} />
                ))}
              </div>
              <span className="text-[8px]">Cotejar en la AEAT</span>
            </div>
          </div>
        </section>

        <section id="funciones" className="scroll-mt-10 py-10">
          <h2 className="font-display text-3xl">{c.featuresTitle}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {c.features.map((f, i) => (
              <article key={f.title} className="paper-card rounded-2xl p-5">
                <span className="text-[11px] uppercase tracking-[0.18em] text-terracotta">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-display text-xl">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="guia" className="mt-6 scroll-mt-10 rounded-3xl border border-line bg-olive px-6 py-10 text-[#f6f3ec] md:px-10">
          <div className="grid gap-8 md:grid-cols-[1fr_1.1fr]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-sand">{c.guideKicker}</p>
              <h2 className="mt-2 font-display text-3xl leading-tight">{c.guideTitle}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#e4e9e2]">{c.guideBody}</p>
              <p className="mt-4 text-xs text-[#c9d3c8]">{c.guideNote}</p>
            </div>
            <ol className="space-y-3">
              {c.guideItems.map((g, i) => (
                <li key={i} className="flex gap-3 rounded-2xl bg-white/8 px-4 py-3 text-sm leading-relaxed">
                  <span className="font-display text-lg text-sand">{i + 1}</span>
                  <span>{g}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="precio" className="scroll-mt-10 py-14">
          <h2 className="text-center font-display text-3xl">{c.pricingTitle}</h2>
          <div className="paper-card mx-auto mt-6 max-w-md rounded-3xl p-7 text-center">
            <p className="text-[11px] uppercase tracking-[0.2em] text-terracotta">{c.trial}</p>
            <p className="mt-2 text-sm text-ink-soft">{c.trialBody}</p>
            <p className="mt-5 font-display text-5xl tabular">
              {c.price}
              <span className="ml-1 text-lg text-muted">{c.perMonth}</span>
            </p>
            <p className="mt-2 text-sm text-muted">{c.cancel}</p>
            <ul className="mt-5 space-y-1.5 text-left text-sm text-ink-soft">
              {c.included.map((x) => (
                <li key={x} className="flex gap-2">
                  <span className="text-olive">✓</span>
                  <span>{x}</span>
                </li>
              ))}
            </ul>
            <Link href="/sign-up" className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-terracotta px-5 py-3 text-sm font-medium text-[#fbf6ee] hover:bg-terracotta-deep">
              {c.pricingCta}
            </Link>
          </div>
        </section>

        <section id="faq" className="scroll-mt-10 pb-14">
          <h2 className="font-display text-3xl">{c.faqTitle}</h2>
          <div className="mt-5 divide-y divide-line rounded-2xl border border-line bg-card">
            {c.faq.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="cursor-pointer list-none font-medium">{f.q}</summary>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-muted md:px-8">
          <p>{c.disclaimer}</p>
          <p>{c.footer}</p>
        </div>
      </footer>
    </div>
  );
}
