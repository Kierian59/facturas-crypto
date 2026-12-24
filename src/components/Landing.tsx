"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

type Lang = "es" | "en" | "fr";
const LANGS: Lang[] = ["es", "en", "fr"];
const KEY = "facturas-crypto-landing-lang";

type Status = "req" | "cond";

type Copy = {
  brandSub: string;
  nav: { features: string; how: string; pricing: string; faq: string; signIn: string; start: string; startShort: string };
  quizBadge: string;
  titleA: string;
  titleB: string;
  subtitle: string;
  ctaQuiz: string;
  signIn: string;
  trialNote: string;
  payWith: string;
  payments: string[];
  cryptoTag: string;
  mock: {
    quizTitle: string;
    quizSub: string;
    modelos: { name: string; status: string; kind: Status }[];
    invoice: string;
    invoiceNo: string;
    issuer: string;
    client: string;
    clientName: string;
    clientPlace: string;
    conceptText: string;
    base: string;
    vat: string;
    total: string;
    payMethod: string;
    payMethodValue: string;
    summary: string;
    quarter: string;
    income: string;
    expenses: string;
    incomeVal: string;
    expensesVal: string;
  };
  audienceTitle: string;
  sectors: string[];
  paymentsLabel: string;
  cardLabel: string;
  cryptoLabel: string;
  howTitle: string;
  howSub: string;
  steps: { title: string; body: string }[];
  compareTitle: string;
  compareSub: string;
  gestoria: { name: string; price: string; items: string[] };
  ours: { name: string; price: string; items: string[] };
  compareNote: string;
  featuresTitle: string;
  featuresSub: string;
  features: { title: string; body: string }[];
  optional: string;
  pricingTitle: string;
  pricingSub: string;
  trial: string;
  trialBody: string;
  price: string;
  perMonth: string;
  cancel: string;
  included: string[];
  pricingCta: string;
  faqTitle: string;
  faq: { q: string; a: string }[];
  finalTitle: string;
  finalBody: string;
  disclaimer: string;
  footerLinks: { how: string; pricing: string; faq: string; signIn: string };
  footer: string;
};

const COPY: Record<Lang, Copy> = {
  es: {
    brandSub: "Autónomos España",
    nav: { features: "Funciones", how: "Cómo funciona", pricing: "Precio", faq: "Preguntas", signIn: "Iniciar sesión", start: "Empezar gratis", startShort: "Empezar" },
    quizBadge: "Nuevo · Quiz IA de Hacienda en 1 minuto",
    titleA: "Factura, controla tus gastos y sabe qué modelos",
    titleB: "presentar a Hacienda.",
    subtitle:
      "La herramienta de facturación y el asistente fiscal para autónomos en España. Un quiz IA de 1 minuto te dice qué modelos te tocan (303, 130, 349, 390, 100…) y la app prepara tus cifras de cada trimestre, sin pagar 80–150 € al mes de gestoría.",
    ctaQuiz: "Empieza gratis con el quiz",
    signIn: "Iniciar sesión",
    trialNote: "7 días gratis · sin tarjeta · luego 8,99 €/mes · cancela cuando quieras",
    payWith: "Cobra por",
    payments: ["Transferencia", "Stripe", "PayPal", "Wise"],
    cryptoTag: "cripto",
    mock: {
      quizTitle: "Tu plan de modelos",
      quizSub: "Resultado del quiz IA",
      modelos: [
        { name: "Modelo 303", status: "Obligatorio", kind: "req" },
        { name: "Modelo 130", status: "Obligatorio", kind: "req" },
        { name: "Modelo 349", status: "Si clientes UE", kind: "cond" },
      ],
      invoice: "FACTURA",
      invoiceNo: "F-2026-0042",
      issuer: "Tu nombre · NIF",
      client: "Cliente",
      clientName: "Estudio Norte S.L.",
      clientPlace: "Madrid, España",
      conceptText: "Diseño de identidad visual",
      base: "Base imponible",
      vat: "IVA 21 %",
      total: "Total",
      payMethod: "Forma de pago",
      payMethodValue: "Transferencia SEPA",
      summary: "Resumen T4",
      quarter: "Ingresos vs gastos",
      income: "Ingresos",
      expenses: "Gastos",
      incomeVal: "12.480 €",
      expensesVal: "3.215 €",
    },
    audienceTitle: "Para todo tipo de autónomos",
    sectors: ["Consultores", "Desarrolladores", "Diseñadores", "Creadores", "Agencias", "E-commerce"],
    paymentsLabel: "Cobras como quieras",
    cardLabel: "Tarjeta",
    cryptoLabel: "Cripto",
    howTitle: "Cómo funciona",
    howSub: "Tres pasos, desde el día que te das de alta.",
    steps: [
      { title: "Haz el quiz IA en 1 min", body: "Responde unas preguntas sobre tu actividad y tus clientes y descubre los modelos exactos que tienes que presentar." },
      { title: "Emite facturas en EUR y guarda tus gastos", body: "Crea facturas en euros con el IVA correcto y arrastra los PDF de tus gastos deducibles." },
      { title: "Declara a Hacienda paso a paso", body: "Sigue la guía integrada con tus cifras listas para cada trimestre: 303, 130 y el resto de modelos." },
    ],
    compareTitle: "¿Gestoría o hacerlo tú con ayuda?",
    compareSub: "Una comparación honesta para que decidas.",
    gestoria: {
      name: "Gestoría tradicional",
      price: "80–150 €/mes",
      items: ["Esperas a que te contesten", "Intercambios de emails cada trimestre", "Facturas, gastos y declaraciones en sitios distintos", "Difícil saber qué modelos te tocan sin preguntar"],
    },
    ours: {
      name: "Facturas Crypto",
      price: "8,99 €/mes",
      items: ["Quiz IA inmediato con tus modelos", "Facturas, gastos y guía 303 / 130 en el mismo sitio", "Tus cifras del trimestre preparadas al momento", "7 días gratis para probarlo, sin tarjeta"],
    },
    compareNote: "Facturas Crypto es una herramienta de orientación y gestión: no presenta tus impuestos ni sustituye el consejo de un profesional cuando tu caso lo requiere.",
    featuresTitle: "Todo lo que necesita tu actividad, en un solo sitio",
    featuresSub: "Desde la primera factura hasta el resumen del trimestre, sin hojas de cálculo.",
    features: [
      { title: "Quiz + asistente IA de Hacienda", body: "Responde 7 preguntas y descubre qué modelos trimestrales y anuales te tocan (303, 130, 349, 390, 100…), con plazos, casillas y un chat IA para tus dudas." },
      { title: "Facturas legales en EUR + PDF", body: "Facturas numeradas con tus datos, NIF del cliente, desglose de IVA y QR de cotejo AEAT. Descárgalas en PDF y envíalas en un clic." },
      { title: "Clientes en España, UE o fuera de la UE", body: "La app aplica el IVA que corresponde según dónde esté tu cliente: 21 %, inversión del sujeto pasivo o no sujeto. Siempre en euros." },
      { title: "Gastos deducibles", body: "Arrastra los PDF de tus proveedores: la app lee proveedor, fecha, base, IVA y total, y calcula tus gastos deducibles." },
      { title: "Resumen trimestral ingresos vs gastos", body: "Ve lo cobrado y lo gastado cada trimestre y una estimación orientativa de tus modelos 303 y 130." },
      { title: "Pagos clásicos y cripto", body: "Registra cobros por transferencia, tarjeta, Stripe, PayPal o Wise. Y si cobras en USDC u otra cripto, también queda su valor en euros." },
    ],
    optional: "Opcional",
    pricingTitle: "Un solo plan, sin sorpresas",
    pricingSub: "Todo incluido desde el primer día de la prueba.",
    trial: "7 días gratis sin tarjeta",
    trialBody: "Prueba todas las funciones durante 7 días. No pedimos tarjeta.",
    price: "8,99 €",
    perMonth: "/ mes",
    cancel: "Después, 8,99 € al mes. Cancela cuando quieras.",
    included: [
      "Quiz IA + asistente IA de modelos Hacienda",
      "Facturas ilimitadas en EUR con PDF",
      "IVA automático para clientes de España, UE y fuera de la UE",
      "Gastos deducibles leídos desde tus PDF",
      "Resumen trimestral ingresos vs gastos (303 / 130)",
      "Guía paso a paso para declarar",
      "Cobros por transferencia, Stripe, PayPal, Wise o cripto",
      "Exportación de tus datos cuando quieras",
    ],
    pricingCta: "Empezar mi prueba gratis",
    faqTitle: "Preguntas frecuentes",
    faq: [
      { q: "¿Necesito cobrar en cripto?", a: "¡No! Funciona para cualquier autónomo que cobre por transferencia, tarjeta, Stripe, PayPal o Wise. La cripto es solo una opción más para quien la necesite." },
      { q: "¿Sustituye a un fiscalista?", a: "No del todo. Te dice qué modelos te tocan y te guía con tus cifras, pero es una herramienta de orientación, no asesoramiento fiscal. Si tu caso es complejo, un profesional puede revisar lo que prepares." },
      { q: "¿Qué pasa tras los 7 días?", a: "Si decides seguir, la suscripción cuesta 8,99 € al mes y puedes cancelarla cuando quieras desde la sección Suscripción. Durante la prueba no pedimos tarjeta." },
      { q: "¿Sirve si facturo a España, la UE o EE. UU.?", a: "Sí. La app aplica el IVA según el país de tu cliente: IVA español para clientes en España, inversión del sujeto pasivo para empresas de la UE y operación no sujeta para clientes fuera de la UE. Y te indica si necesitas el modelo 349." },
      { q: "¿La app presenta mis impuestos?", a: "No. Prepara tus datos y te explica paso a paso qué declarar. La presentación la haces tú (o tu gestor) en la sede electrónica de la AEAT." },
    ],
    finalTitle: "Descubre en 1 minuto qué tienes que declarar",
    finalBody: "Haz el quiz IA gratis y empieza a ordenar tus facturas y gastos hoy mismo.",
    disclaimer: "Facturas Crypto es una herramienta de gestión y orientación. No es asesoramiento fiscal ni un sistema VERI*FACTU.",
    footerLinks: { how: "Cómo funciona", pricing: "Precio", faq: "Preguntas", signIn: "Iniciar sesión" },
    footer: "© 2026 Facturas Crypto",
  },
  en: {
    brandSub: "Self-employed in Spain",
    nav: { features: "Features", how: "How it works", pricing: "Pricing", faq: "FAQ", signIn: "Sign in", start: "Start free", startShort: "Start" },
    quizBadge: "New · 1-minute AI tax quiz",
    titleA: "Invoice, track your expenses and know which tax forms",
    titleB: "to file with Hacienda.",
    subtitle:
      "The invoicing tool and tax assistant for self-employed professionals (autónomos) in Spain. A 1-minute AI quiz tells you which forms you need (303, 130, 349, 390, 100…) and the app prepares your figures for every quarter, without paying €80–150 a month for an accountant.",
    ctaQuiz: "Start free with the quiz",
    signIn: "Sign in",
    trialNote: "7 days free · no card · then €8.99/month · cancel anytime",
    payWith: "Get paid by",
    payments: ["Bank transfer", "Stripe", "PayPal", "Wise"],
    cryptoTag: "crypto",
    mock: {
      quizTitle: "Your tax form plan",
      quizSub: "AI quiz result",
      modelos: [
        { name: "Modelo 303", status: "Required", kind: "req" },
        { name: "Modelo 130", status: "Required", kind: "req" },
        { name: "Modelo 349", status: "If EU clients", kind: "cond" },
      ],
      invoice: "INVOICE",
      invoiceNo: "F-2026-0042",
      issuer: "Your name · NIF",
      client: "Client",
      clientName: "Estudio Norte S.L.",
      clientPlace: "Madrid, Spain",
      conceptText: "Visual identity design",
      base: "Taxable base",
      vat: "VAT 21%",
      total: "Total",
      payMethod: "Payment method",
      payMethodValue: "SEPA bank transfer",
      summary: "Q4 summary",
      quarter: "Income vs expenses",
      income: "Income",
      expenses: "Expenses",
      incomeVal: "€12,480",
      expensesVal: "€3,215",
    },
    audienceTitle: "For every kind of self-employed professional",
    sectors: ["Consultants", "Developers", "Designers", "Creators", "Agencies", "E-commerce"],
    paymentsLabel: "Get paid however you like",
    cardLabel: "Card",
    cryptoLabel: "Crypto",
    howTitle: "How it works",
    howSub: "Three steps, from the day you sign up.",
    steps: [
      { title: "Take the 1-minute AI quiz", body: "Answer a few questions about your activity and your clients and discover exactly which forms you have to file." },
      { title: "Issue invoices in EUR and save your expenses", body: "Create invoices in euros with the right VAT and drop in the PDFs of your deductible expenses." },
      { title: "File with Hacienda step by step", body: "Follow the built-in guide with your figures ready for each quarter: 303, 130 and the rest of your forms." },
    ],
    compareTitle: "Accountant, or doing it yourself with help?",
    compareSub: "An honest comparison to help you decide.",
    gestoria: {
      name: "Traditional accountant",
      price: "€80–150/month",
      items: ["You wait for replies", "Email back-and-forth every quarter", "Invoices, expenses and filings in different places", "Hard to know which forms apply without asking"],
    },
    ours: {
      name: "Facturas Crypto",
      price: "€8.99/month",
      items: ["Instant AI quiz with your forms", "Invoices, expenses and 303 / 130 guide in one place", "Your quarterly figures ready right away", "7 days free to try it, no card"],
    },
    compareNote: "Facturas Crypto is a guidance and management tool: it does not file your taxes and does not replace professional advice when your situation calls for it.",
    featuresTitle: "Everything your business needs, in one place",
    featuresSub: "From your first invoice to the quarterly summary, without spreadsheets.",
    features: [
      { title: "AI tax quiz + assistant", body: "Answer 7 questions and find out which quarterly and annual forms apply to you (303, 130, 349, 390, 100…), with deadlines, boxes and an AI chat for your questions." },
      { title: "Compliant invoices in EUR + PDF", body: "Numbered invoices with your details, the client's tax ID, VAT breakdown and the AEAT verification QR code. Download them as PDF and send them in one click." },
      { title: "Clients in Spain, the EU or outside the EU", body: "The app applies the right VAT depending on where your client is: 21%, reverse charge or not subject. Always in euros." },
      { title: "Deductible expenses", body: "Drop in your suppliers' PDFs: the app reads supplier, date, base, VAT and total, and works out your deductible expenses." },
      { title: "Quarterly income vs expenses summary", body: "See what you earned and spent each quarter, plus an indicative estimate of your 303 and 130 forms." },
      { title: "Classic payments and crypto", body: "Record payments by bank transfer, card, Stripe, PayPal or Wise. And if you get paid in USDC or another crypto, its euro value is saved too." },
    ],
    optional: "Optional",
    pricingTitle: "One plan, no surprises",
    pricingSub: "Everything included from the first day of your trial.",
    trial: "7 days free, no card",
    trialBody: "Try every feature for 7 days. We don't ask for a card.",
    price: "€8.99",
    perMonth: "/ month",
    cancel: "Then €8.99 per month. Cancel anytime.",
    included: [
      "AI quiz + AI assistant for Hacienda forms",
      "Unlimited invoices in EUR with PDF",
      "Automatic VAT for clients in Spain, the EU and outside the EU",
      "Deductible expenses read from your PDFs",
      "Quarterly income vs expenses summary (303 / 130)",
      "Step-by-step filing guide",
      "Payments by bank transfer, Stripe, PayPal, Wise or crypto",
      "Export your data whenever you want",
    ],
    pricingCta: "Start my free trial",
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "Do I need to get paid in crypto?", a: "No! It works for any self-employed professional paid by bank transfer, card, Stripe, PayPal or Wise. Crypto is just one more option for those who need it." },
      { q: "Does it replace a tax advisor?", a: "Not entirely. It tells you which forms apply and guides you with your figures, but it is a guidance tool, not tax advice. If your situation is complex, a professional can review what you prepare." },
      { q: "What happens after the 7 days?", a: "If you decide to continue, the subscription costs €8.99 per month and you can cancel anytime from the Subscription section. We don't ask for a card during the trial." },
      { q: "Does it work if I invoice Spain, the EU or the US?", a: "Yes. The app applies VAT based on your client's country: Spanish VAT for clients in Spain, reverse charge for EU businesses and not subject for clients outside the EU. It also tells you whether you need form 349." },
      { q: "Does the app file my taxes?", a: "No. It prepares your data and explains step by step what to declare. You (or your accountant) file on the AEAT online portal." },
    ],
    finalTitle: "Find out in 1 minute what you need to declare",
    finalBody: "Take the AI quiz for free and start organising your invoices and expenses today.",
    disclaimer: "Facturas Crypto is a management and guidance tool. It is not tax advice and not a VERI*FACTU system.",
    footerLinks: { how: "How it works", pricing: "Pricing", faq: "FAQ", signIn: "Sign in" },
    footer: "© 2026 Facturas Crypto",
  },
  fr: {
    brandSub: "Autónomos Espagne",
    nav: { features: "Fonctions", how: "Comment ça marche", pricing: "Tarif", faq: "Questions", signIn: "Se connecter", start: "Commencer gratuitement", startShort: "Commencer" },
    quizBadge: "Nouveau · Quiz IA fiscal en 1 minute",
    titleA: "Facture, suis tes dépenses et sache quels modèles",
    titleB: "déclarer à Hacienda.",
    subtitle:
      "L'outil de facturation et l'assistant fiscal pour les autónomos en Espagne. Un quiz IA d'1 minute t'indique les modèles à remplir (303, 130, 349, 390, 100…) et l'app prépare tes chiffres de chaque trimestre, sans payer 80 à 150 € par mois de gestoría.",
    ctaQuiz: "Commence gratuitement avec le quiz",
    signIn: "Se connecter",
    trialNote: "7 jours gratuits · sans carte · puis 8,99 €/mois · résiliable à tout moment",
    payWith: "Encaisse par",
    payments: ["Virement", "Stripe", "PayPal", "Wise"],
    cryptoTag: "crypto",
    mock: {
      quizTitle: "Ton plan de modèles",
      quizSub: "Résultat du quiz IA",
      modelos: [
        { name: "Modelo 303", status: "Obligatoire", kind: "req" },
        { name: "Modelo 130", status: "Obligatoire", kind: "req" },
        { name: "Modelo 349", status: "Si clients UE", kind: "cond" },
      ],
      invoice: "FACTURE",
      invoiceNo: "F-2026-0042",
      issuer: "Ton nom · NIF",
      client: "Client",
      clientName: "Estudio Norte S.L.",
      clientPlace: "Madrid, Espagne",
      conceptText: "Design d'identité visuelle",
      base: "Base imposable",
      vat: "TVA 21 %",
      total: "Total",
      payMethod: "Moyen de paiement",
      payMethodValue: "Virement SEPA",
      summary: "Résumé T4",
      quarter: "Recettes vs dépenses",
      income: "Recettes",
      expenses: "Dépenses",
      incomeVal: "12 480 €",
      expensesVal: "3 215 €",
    },
    audienceTitle: "Pour tous les types d'autónomos",
    sectors: ["Consultants", "Développeurs", "Designers", "Créateurs", "Agences", "E-commerce"],
    paymentsLabel: "Encaisse comme tu veux",
    cardLabel: "Carte",
    cryptoLabel: "Crypto",
    howTitle: "Comment ça marche",
    howSub: "Trois étapes, dès le jour de ton inscription.",
    steps: [
      { title: "Fais le quiz IA en 1 min", body: "Réponds à quelques questions sur ton activité et tes clients et découvre les modèles exacts que tu dois remplir." },
      { title: "Émets tes factures en EUR et garde tes dépenses", body: "Crée des factures en euros avec la bonne TVA et glisse les PDF de tes dépenses déductibles." },
      { title: "Déclare à Hacienda pas à pas", body: "Suis le guide intégré avec tes chiffres prêts pour chaque trimestre : 303, 130 et tes autres modèles." },
    ],
    compareTitle: "Gestoría, ou le faire soi-même avec de l'aide ?",
    compareSub: "Une comparaison honnête pour t'aider à choisir.",
    gestoria: {
      name: "Gestoría traditionnelle",
      price: "80–150 €/mois",
      items: ["Tu attends qu'on te réponde", "Des échanges d'emails chaque trimestre", "Factures, dépenses et déclarations à des endroits différents", "Difficile de savoir quels modèles te concernent sans demander"],
    },
    ours: {
      name: "Facturas Crypto",
      price: "8,99 €/mois",
      items: ["Quiz IA immédiat avec tes modèles", "Factures, dépenses et guide 303 / 130 au même endroit", "Tes chiffres du trimestre prêts tout de suite", "7 jours gratuits pour essayer, sans carte"],
    },
    compareNote: "Facturas Crypto est un outil d'orientation et de gestion : il ne dépose pas tes déclarations et ne remplace pas l'avis d'un professionnel quand ta situation le demande.",
    featuresTitle: "Tout ce dont ton activité a besoin, au même endroit",
    featuresSub: "De la première facture au résumé du trimestre, sans tableur.",
    features: [
      { title: "Quiz + assistant IA Hacienda", body: "Réponds à 7 questions et découvre quels modèles trimestriels et annuels te concernent (303, 130, 349, 390, 100…), avec délais, cases et un chat IA pour tes questions." },
      { title: "Factures conformes en EUR + PDF", body: "Factures numérotées avec tes données, le NIF du client, le détail de la TVA et le QR de vérification AEAT. Télécharge-les en PDF et envoie-les en un clic." },
      { title: "Clients en Espagne, dans l'UE ou hors UE", body: "L'app applique la TVA adaptée selon le pays du client : 21 %, autoliquidation ou non soumise. Toujours en euros." },
      { title: "Dépenses déductibles", body: "Glisse les PDF de tes fournisseurs : l'app lit fournisseur, date, base, TVA et total, et calcule tes dépenses déductibles." },
      { title: "Résumé trimestriel recettes vs dépenses", body: "Vois ce que tu as encaissé et dépensé chaque trimestre, avec une estimation indicative de tes modèles 303 et 130." },
      { title: "Paiements classiques et crypto", body: "Enregistre les paiements par virement, carte, Stripe, PayPal ou Wise. Et si tu es payé en USDC ou autre crypto, sa valeur en euros est conservée aussi." },
    ],
    optional: "En option",
    pricingTitle: "Un seul tarif, sans surprise",
    pricingSub: "Tout est inclus dès le premier jour de l'essai.",
    trial: "7 jours gratuits sans carte",
    trialBody: "Teste toutes les fonctions pendant 7 jours. Sans carte bancaire.",
    price: "8,99 €",
    perMonth: "/ mois",
    cancel: "Ensuite, 8,99 € par mois. Résiliable à tout moment.",
    included: [
      "Quiz IA + assistant IA des modèles Hacienda",
      "Factures illimitées en EUR avec PDF",
      "TVA automatique pour les clients en Espagne, dans l'UE et hors UE",
      "Dépenses déductibles lues depuis tes PDF",
      "Résumé trimestriel recettes vs dépenses (303 / 130)",
      "Guide pas à pas pour déclarer",
      "Paiements par virement, Stripe, PayPal, Wise ou crypto",
      "Export de tes données quand tu veux",
    ],
    pricingCta: "Commencer mon essai gratuit",
    faqTitle: "Questions fréquentes",
    faq: [
      { q: "Faut-il être payé en crypto ?", a: "Non ! Ça marche pour tout autónomo payé par virement, carte, Stripe, PayPal ou Wise. La crypto n'est qu'une option de plus pour ceux qui en ont besoin." },
      { q: "Est-ce que ça remplace un fiscaliste ?", a: "Pas entièrement. L'outil t'indique quels modèles te concernent et te guide avec tes chiffres, mais c'est un outil d'orientation, pas un conseil fiscal. Si ta situation est complexe, un professionnel peut vérifier ce que tu prépares." },
      { q: "Que se passe-t-il après les 7 jours ?", a: "Si tu décides de continuer, l'abonnement coûte 8,99 € par mois et tu peux le résilier à tout moment depuis la section Abonnement. Aucune carte n'est demandée pendant l'essai." },
      { q: "Est-ce adapté si je facture l'Espagne, l'UE ou les États-Unis ?", a: "Oui. L'app applique la TVA selon le pays du client : TVA espagnole pour les clients en Espagne, autoliquidation pour les entreprises de l'UE et opération non soumise pour les clients hors UE. Elle t'indique aussi si tu as besoin du modèle 349." },
      { q: "L'app dépose-t-elle mes déclarations ?", a: "Non. Elle prépare tes données et t'explique pas à pas quoi déclarer. Le dépôt se fait par toi (ou ton gestionnaire) sur le site de l'AEAT." },
    ],
    finalTitle: "Découvre en 1 minute ce que tu dois déclarer",
    finalBody: "Fais le quiz IA gratuitement et commence à organiser tes factures et tes dépenses dès aujourd'hui.",
    disclaimer: "Facturas Crypto est un outil de gestion et d'orientation. Ce n'est pas un conseil fiscal ni un système VERI*FACTU.",
    footerLinks: { how: "Comment ça marche", pricing: "Tarif", faq: "Questions", signIn: "Se connecter" },
    footer: "© 2026 Facturas Crypto",
  },
};

/* ---------- small UI pieces ---------- */

function Icon({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {children}
    </svg>
  );
}

const FEATURE_ICONS: ReactNode[] = [
  <>
    <path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4L12 3z" />
    <path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" />
  </>,
  <>
    <path d="M7 3h7l4 4v14H7z" />
    <path d="M14 3v4h4" />
    <path d="M10 12h5M10 15.5h5" />
  </>,
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" />
  </>,
  <>
    <path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
    <path d="M12 3v11" />
    <path d="M8 10l4 4 4-4" />
  </>,
  <>
    <path d="M4 20h16" />
    <rect x="6" y="10" width="3.5" height="7" rx="0.8" />
    <rect x="14.5" y="6" width="3.5" height="11" rx="0.8" />
  </>,
  <>
    <rect x="2.5" y="6" width="19" height="12.5" rx="2.2" />
    <path d="M2.5 10h19" />
    <path d="M6 15h4" />
  </>,
];

function Check({ className = "" }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M5 12.5l4.2 4.2L19 7" />
    </Icon>
  );
}

function Cross({ className = "" }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M7 7l10 10M17 7L7 17" />
    </Icon>
  );
}

function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 2.5l2.1 5.6 5.6 2.1-5.6 2.1L12 17.9l-2.1-5.6L4.3 10.2l5.6-2.1L12 2.5z" />
      <path d="M19 15.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3z" opacity=".7" />
    </svg>
  );
}

function LangSwitch({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="inline-flex rounded-full border border-line bg-card/70 p-0.5" role="group" aria-label="ES / EN / FR">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => onChange(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-2 py-1 text-[11px] font-semibold uppercase tracking-wide transition-colors sm:px-2.5 ${
            lang === l ? "bg-ink text-[#fbf6ee]" : "text-ink-soft hover:bg-paper-2"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function Brand({ sub }: { sub: string }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2.5">
      <span className="stamp shrink-0 text-base">F</span>
      <span className="flex min-w-0 flex-col leading-none">
        <span className="whitespace-nowrap font-display text-[1.05rem] tracking-tight max-[389px]:hidden sm:text-[1.15rem]">Facturas Crypto</span>
        <span className="mt-1 hidden truncate text-[11px] text-muted min-[400px]:block">{sub}</span>
      </span>
    </Link>
  );
}

/* ---------- hero mockup ---------- */

function HeroMock({ m }: { m: Copy["mock"] }) {
  return (
    <div className="relative mx-auto w-full max-w-[520px] lg:max-w-none" aria-hidden>
      <div className="absolute inset-x-3 bottom-2 top-6 rounded-[2rem] border border-line/70 bg-gradient-to-br from-olive-mist/70 via-card/60 to-[#f1dccb]/70 sm:inset-x-8" />
      <div
        className="absolute inset-x-3 bottom-2 top-6 rounded-[2rem] opacity-40 sm:inset-x-8"
        style={{ backgroundImage: "radial-gradient(rgba(26,23,18,0.16) 1px, transparent 1px)", backgroundSize: "16px 16px" }}
      />

      <div className="relative px-1 pb-6 pt-2 sm:px-4 sm:pb-10">
        {/* Quiz result card */}
        <div className="paper-card relative z-20 ml-auto w-[88%] rounded-2xl p-4 sm:w-[78%] sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-olive text-[#f6f3ec]">
              <Sparkle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{m.quizTitle}</p>
              <p className="truncate text-[11px] text-muted">{m.quizSub}</p>
            </div>
            <span className="ml-auto hidden rounded-full bg-olive-mist px-2 py-0.5 text-[10px] font-medium text-olive sm:inline">IA</span>
          </div>
          <ul className="mt-3.5 space-y-1.5">
            {m.modelos.map((mo) => (
              <li key={mo.name} className="flex items-center justify-between gap-2 rounded-xl border border-line/70 bg-paper/60 px-3 py-2">
                <span className="flex items-center gap-2 text-[13px] font-medium">
                  <span className={`h-1.5 w-1.5 rounded-full ${mo.kind === "req" ? "bg-terracotta" : "bg-sand"}`} />
                  {mo.name}
                </span>
                <span
                  className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                    mo.kind === "req" ? "bg-terracotta/10 text-terracotta-deep" : "bg-sand/20 text-warn"
                  }`}
                >
                  {mo.status}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Invoice card */}
        <div className="paper-card relative z-10 -mt-6 w-[86%] -rotate-[1.2deg] rounded-2xl p-4 text-[11px] leading-snug sm:-mt-8 sm:w-[70%] sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-lg leading-none tracking-tight">{m.invoice}</p>
              <p className="mt-1 text-[10px] text-muted">{m.issuer}</p>
            </div>
            <div className="text-right text-[10px] text-muted tabular">
              <p className="font-medium text-ink">{m.invoiceNo}</p>
              <p>15/10/2026</p>
            </div>
          </div>
          <div className="mt-3 rounded-lg bg-paper/70 px-2.5 py-2">
            <p className="text-[9.5px] text-muted">{m.client}</p>
            <p className="font-medium">{m.clientName}</p>
            <p className="text-[10px] text-ink-soft">{m.clientPlace}</p>
          </div>
          <div className="mt-3 flex justify-between gap-3 border-b border-line pb-1.5">
            <span className="min-w-0 truncate">{m.conceptText}</span>
            <span className="tabular">1.200,00 €</span>
          </div>
          <div className="mt-1.5 space-y-0.5 text-ink-soft">
            <div className="flex justify-between"><span>{m.base}</span><span className="tabular">1.200,00 €</span></div>
            <div className="flex justify-between"><span>{m.vat}</span><span className="tabular">252,00 €</span></div>
            <div className="flex justify-between border-t border-line pt-1 text-[12px] font-semibold text-ink"><span>{m.total}</span><span className="tabular">1.452,00 €</span></div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 pb-9 sm:pb-12">
            <p className="text-[9.5px] text-muted">
              {m.payMethod}: <span className="text-ink-soft">{m.payMethodValue}</span>
            </p>
            <div className="grid h-8 w-8 shrink-0 grid-cols-4 gap-[1.5px] rounded-sm border border-line bg-white p-1">
              {Array.from({ length: 16 }).map((_, i) => (
                <span key={i} className={[0, 1, 3, 4, 6, 9, 10, 12, 15, 7].includes(i) ? "bg-ink" : "bg-white"} />
              ))}
            </div>
          </div>
        </div>

        {/* Quarterly summary strip */}
        <div className="paper-card relative z-30 -mt-9 ml-auto w-[92%] rounded-2xl p-3.5 sm:-mt-12 sm:w-[80%] sm:p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[13px] font-semibold">{m.summary}</p>
            <p className="text-[10.5px] text-muted">{m.quarter}</p>
          </div>
          <div className="mt-2.5 space-y-2">
            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-ink-soft">{m.income}</span>
                <span className="font-medium tabular">{m.incomeVal}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-2">
                <div className="h-full w-[88%] rounded-full bg-olive" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-ink-soft">{m.expenses}</span>
                <span className="font-medium tabular">{m.expensesVal}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-2">
                <div className="h-full w-[26%] rounded-full bg-terracotta" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepVisual({ i, c }: { i: number; c: Copy }) {
  const m = c.mock;
  if (i === 0) {
    return (
      <div className="rounded-xl border border-line/80 bg-paper/60 p-3">
        <div className="flex items-center justify-between text-[10.5px] text-muted">
          <span className="flex items-center gap-1 text-olive"><Sparkle className="h-3 w-3" /> Quiz IA</span>
          <span className="tabular">5 / 7</span>
        </div>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-paper-2"><div className="h-full w-[71%] rounded-full bg-olive" /></div>
        <div className="mt-2.5 space-y-1">
          {m.modelos.map((mo) => (
            <div key={mo.name} className="flex items-center justify-between gap-2 rounded-lg border border-line/70 bg-card px-2 py-1 text-[11px]">
              <span className="font-medium">{mo.name}</span>
              <span className={mo.kind === "req" ? "text-terracotta-deep" : "text-warn"}>{mo.status}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (i === 1) {
    return (
      <div className="rounded-xl border border-dashed border-terracotta/40 bg-paper/60 p-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-terracotta/10 text-terracotta">
            <Icon className="h-4 w-4">{FEATURE_ICONS[3]}</Icon>
          </span>
          <div className="min-w-0 flex-1 text-[11px]">
            <p className="truncate font-medium">factura-proveedor.pdf</p>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-paper-2"><div className="h-full w-full rounded-full bg-terracotta/70" /></div>
          </div>
          <Check className="h-4 w-4 shrink-0 text-olive" />
        </div>
        <div className="mt-2.5 rounded-lg bg-card px-2.5 py-2 text-[11px]">
          <div className="flex justify-between gap-2"><span className="truncate text-ink-soft">{m.invoiceNo}</span><span className="text-muted">{m.payMethodValue}</span></div>
          <div className="mt-1 flex justify-between font-medium"><span>{m.total}</span><span className="tabular">1.452,00 €</span></div>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-line/80 bg-paper/60 p-3 text-[11px]">
      <div className="flex items-baseline justify-between">
        <span className="font-medium">{m.summary}</span>
        <span className="text-[10px] text-muted">{m.quarter}</span>
      </div>
      <div className="mt-2 space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-ink-soft">{m.income}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-2"><span className="block h-full w-[88%] rounded-full bg-olive" /></span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-ink-soft">{m.expenses}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-2"><span className="block h-full w-[26%] rounded-full bg-terracotta" /></span>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between rounded-lg bg-olive px-2.5 py-1.5 text-[#f6f3ec]">
        <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5" />{m.modelos[0].name} · {m.modelos[1].name}</span>
      </div>
    </div>
  );
}

/* ---------- page ---------- */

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
    <div className="relative min-h-dvh overflow-x-clip">
      {/* worked background */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1100px] overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-terracotta/[0.10] blur-3xl" />
        <div className="absolute -right-32 top-10 h-[560px] w-[560px] rounded-full bg-olive/[0.12] blur-3xl" />
        <div className="absolute left-1/3 top-[520px] h-[380px] w-[520px] rounded-full bg-sand/[0.14] blur-3xl" />
        <div
          className="absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent)]"
          style={{ backgroundImage: "radial-gradient(rgba(26,23,18,0.10) 1px, transparent 1px)", backgroundSize: "24px 24px" }}
        />
      </div>

      {/* header */}
      <header className="sticky top-0 z-40 border-b border-line/60 bg-paper/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-3 md:px-8">
          <Brand sub={c.brandSub} />
          <nav className="ml-auto hidden items-center gap-6 text-sm text-ink-soft lg:flex">
            <a href="#como-funciona" className="transition-colors hover:text-ink">{c.nav.how}</a>
            <a href="#funciones" className="transition-colors hover:text-ink">{c.nav.features}</a>
            <a href="#precio" className="transition-colors hover:text-ink">{c.nav.pricing}</a>
            <a href="#faq" className="transition-colors hover:text-ink">{c.nav.faq}</a>
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-6">
            <LangSwitch lang={lang} onChange={change} />
            <Link href="/sign-in" className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-card hover:text-ink sm:inline-flex">
              {c.nav.signIn}
            </Link>
            <Link href="/sign-up" className="rounded-full bg-ink px-3.5 py-2 text-[13px] font-medium text-[#fbf6ee] shadow-sm transition-colors hover:bg-olive sm:px-4 sm:text-sm">
              <span className="sm:hidden">{c.nav.startShort}</span>
              <span className="hidden sm:inline">{c.nav.start}</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 md:px-8 md:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24 lg:pt-20">
          <div className="min-w-0">
            <Link
              href="/sign-up"
              className="inline-flex max-w-full items-center gap-2 rounded-full border border-olive/25 bg-card/80 py-1 pl-1 pr-3.5 text-xs font-medium text-olive shadow-sm backdrop-blur transition-colors hover:border-olive/50 sm:text-[13px]"
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-olive text-[#f6f3ec]">
                <Sparkle className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">{c.quizBadge}</span>
            </Link>
            <h1 className="mt-6 font-display text-[2.35rem] leading-[1.04] tracking-[-0.02em] sm:text-5xl lg:text-[3.6rem]">
              {c.titleA} <span className="text-olive">{c.titleB}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft md:text-lg">{c.subtitle}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/sign-up"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-terracotta px-6 py-3.5 text-[15px] font-medium text-[#fbf6ee] shadow-[0_10px_24px_-10px_rgba(156,74,43,0.7)] transition-colors hover:bg-terracotta-deep"
              >
                <Sparkle className="h-4 w-4" />
                {c.ctaQuiz}
              </Link>
              <Link
                href="/sign-in"
                className="inline-flex items-center justify-center rounded-full border border-line bg-card/70 px-6 py-3.5 text-[15px] font-medium text-ink transition-colors hover:bg-card"
              >
                {c.signIn}
              </Link>
            </div>
            <p className="mt-4 text-[13px] text-muted">{c.trialNote}</p>
            <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
              <span className="mr-1 text-muted">{c.payWith}</span>
              {c.payments.map((p) => (
                <span key={p} className="rounded-full border border-line bg-card/70 px-2.5 py-1">{p}</span>
              ))}
              <span className="rounded-full border border-dashed border-line px-2.5 py-1 text-muted">+ {c.cryptoTag}</span>
            </div>
          </div>
          <HeroMock m={c.mock} />
        </section>

        {/* audience band */}
        <section className="border-y border-line/70 bg-card/55 backdrop-blur-sm">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-[auto_1fr] md:items-center md:gap-10 md:px-8">
            <p className="font-display text-xl leading-tight md:max-w-[12rem]">{c.audienceTitle}</p>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {c.sectors.map((s) => (
                  <span key={s} className="rounded-full bg-olive-mist/80 px-3.5 py-1.5 text-sm font-medium text-olive">{s}</span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="mr-1 text-xs text-muted">{c.paymentsLabel}</span>
                {["Transferencia SEPA", "Stripe", "PayPal", "Wise", c.cardLabel].map((p) => (
                  <span key={p} className="rounded-full border border-line bg-card px-3 py-1 text-[13px] text-ink-soft">{p}</span>
                ))}
                <span className="rounded-full border border-dashed border-line px-3 py-1 text-[13px] text-muted">
                  {c.cryptoLabel} · {c.optional.toLowerCase()}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* how it works */}
        <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 md:px-8 md:py-24">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl leading-tight tracking-[-0.015em] md:text-[2.6rem]">{c.howTitle}</h2>
            <p className="mt-3 text-base text-ink-soft">{c.howSub}</p>
          </div>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {c.steps.map((s, i) => (
              <li key={s.title} className="paper-card relative flex flex-col rounded-3xl p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink font-display text-lg text-[#fbf6ee] tabular">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span aria-hidden className="h-px flex-1 bg-line/70" />
                </div>
                <h3 className="mt-5 font-display text-[1.35rem] leading-snug">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.body}</p>
                <div className="mt-5 md:mt-auto md:pt-5">
                  <StepVisual i={i} c={c} />
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* comparison */}
        <section className="mx-auto max-w-6xl px-4 pb-20 md:px-8 md:pb-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl leading-tight tracking-[-0.015em] md:text-[2.6rem]">{c.compareTitle}</h2>
            <p className="mt-3 text-base text-ink-soft">{c.compareSub}</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl border border-line bg-paper-2/50 p-6 md:p-8">
              <p className="text-sm font-medium text-ink-soft">{c.gestoria.name}</p>
              <p className="mt-2 font-display text-4xl tracking-tight text-ink-soft tabular">{c.gestoria.price}</p>
              <ul className="mt-6 space-y-3 text-sm text-ink-soft">
                {c.gestoria.items.map((x) => (
                  <li key={x} className="flex gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink/[0.07] text-muted"><Cross className="h-3 w-3" /></span>
                    <span>{x}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative overflow-hidden rounded-3xl bg-olive p-6 text-[#f6f3ec] shadow-[0_24px_50px_-28px_rgba(47,74,60,0.8)] md:p-8">
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sand/20 blur-2xl" />
              <div className="relative flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium text-[#dfe8e1]">{c.ours.name}</p>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#f1e3c8]">{c.trial}</span>
              </div>
              <p className="relative mt-2 font-display text-4xl tracking-tight tabular">{c.ours.price}</p>
              <ul className="relative mt-6 space-y-3 text-sm">
                {c.ours.items.map((x) => (
                  <li key={x} className="flex gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sand/25 text-[#f1e3c8]"><Check className="h-3 w-3" /></span>
                    <span>{x}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mx-auto mt-5 max-w-3xl text-center text-xs leading-relaxed text-muted">{c.compareNote}</p>
        </section>

        {/* features */}
        <section id="funciones" className="scroll-mt-20 border-y border-line/70 bg-card/45">
          <div className="mx-auto max-w-6xl px-4 py-20 md:px-8 md:py-24">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl leading-tight tracking-[-0.015em] md:text-[2.6rem]">{c.featuresTitle}</h2>
              <p className="mt-3 text-base text-ink-soft">{c.featuresSub}</p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {c.features.map((f, i) => (
                <article key={f.title} className="paper-card relative rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <span className={`grid h-11 w-11 place-items-center rounded-2xl ${i === 0 ? "bg-olive text-[#f6f3ec]" : "bg-olive-mist text-olive"}`}>
                      <Icon className="h-5 w-5">{FEATURE_ICONS[i]}</Icon>
                    </span>
                    {i === 5 && <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">{c.optional}</span>}
                  </div>
                  <h3 className="mt-5 font-display text-xl leading-snug">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* pricing */}
        <section id="precio" className="relative mx-auto max-w-6xl scroll-mt-20 px-4 py-20 md:px-8 md:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl leading-tight tracking-[-0.015em] md:text-[2.6rem]">{c.pricingTitle}</h2>
            <p className="mt-3 text-base text-ink-soft">{c.pricingSub}</p>
          </div>
          <div className="paper-card relative mx-auto mt-10 max-w-lg overflow-hidden rounded-[2rem] p-7 sm:p-9">
            <div aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-terracotta via-sand to-olive" />
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-olive-mist px-3 py-1 text-xs font-medium text-olive">
                <Check className="h-3.5 w-3.5" />
                {c.trial}
              </span>
              <p className="mt-5 font-display text-6xl leading-none tracking-tight tabular">
                {c.price}
                <span className="ml-1.5 font-sans text-lg text-muted">{c.perMonth}</span>
              </p>
              <p className="mt-3 text-sm text-ink-soft">{c.cancel}</p>
            </div>
            <ul className="mt-7 space-y-2.5 border-t border-line/70 pt-6 text-sm text-ink-soft">
              {c.included.map((x) => (
                <li key={x} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-olive-mist text-olive"><Check className="h-3 w-3" /></span>
                  <span>{x}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/sign-up"
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-terracotta px-5 py-3.5 text-[15px] font-medium text-[#fbf6ee] shadow-[0_10px_24px_-10px_rgba(156,74,43,0.7)] transition-colors hover:bg-terracotta-deep"
            >
              <Sparkle className="h-4 w-4" />
              {c.pricingCta}
            </Link>
            <p className="mt-3 text-center text-xs text-muted">{c.trialBody}</p>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pb-20 md:px-8 md:pb-24">
          <h2 className="text-center font-display text-3xl leading-tight tracking-[-0.015em] md:text-[2.6rem]">{c.faqTitle}</h2>
          <div className="mt-8 space-y-3">
            {c.faq.map((f) => (
              <details key={f.q} className="group paper-card rounded-2xl px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                  <span>{f.q}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-ink-soft transition-transform group-open:rotate-45">
                    <Icon className="h-3.5 w-3.5"><path d="M12 5v14M5 12h14" /></Icon>
                  </span>
                </summary>
                <p className="mt-3 pr-10 text-sm leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* final cta */}
        <section className="mx-auto max-w-6xl px-4 pb-20 md:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-12 text-center text-[#fbf6ee] md:px-12 md:py-16">
            <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-terracotta/30 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-olive/60 blur-3xl" />
            <h2 className="relative mx-auto max-w-2xl font-display text-3xl leading-tight tracking-[-0.015em] md:text-[2.6rem]">{c.finalTitle}</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-sm text-[#e6dfd2] md:text-base">{c.finalBody}</p>
            <div className="relative mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#fbf6ee] px-6 py-3.5 text-[15px] font-medium text-ink transition-colors hover:bg-sand">
                <Sparkle className="h-4 w-4 text-terracotta" />
                {c.ctaQuiz}
              </Link>
              <Link href="/sign-in" className="inline-flex items-center justify-center rounded-full border border-white/25 px-6 py-3.5 text-[15px] font-medium text-[#fbf6ee] transition-colors hover:bg-white/10">
                {c.signIn}
              </Link>
            </div>
            <p className="relative mt-4 text-xs text-[#cfc6b6]">{c.trialNote}</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between md:px-8">
          <div className="max-w-md">
            <Brand sub={c.brandSub} />
            <p className="mt-4 text-xs leading-relaxed text-muted">{c.disclaimer}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-soft">
            <a href="#como-funciona" className="hover:text-ink">{c.footerLinks.how}</a>
            <a href="#precio" className="hover:text-ink">{c.footerLinks.pricing}</a>
            <a href="#faq" className="hover:text-ink">{c.footerLinks.faq}</a>
            <Link href="/sign-in" className="hover:text-ink">{c.footerLinks.signIn}</Link>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-8 text-xs text-muted md:px-8">{c.footer}</div>
      </footer>
    </div>
  );
}
