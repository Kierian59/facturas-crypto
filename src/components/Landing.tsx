"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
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
      name: "SINFISCA",
      price: "8,99 €/mes",
      items: ["Quiz IA inmediato con tus modelos", "Facturas, gastos y guía 303 / 130 en el mismo sitio", "Tus cifras del trimestre preparadas al momento", "7 días gratis para probarlo, sin tarjeta"],
    },
    compareNote: "SINFISCA es una herramienta de orientación y gestión: no presenta tus impuestos ni sustituye el consejo de un profesional cuando tu caso lo requiere.",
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
    disclaimer: "SINFISCA es una herramienta de gestión y orientación. No es asesoramiento fiscal ni un sistema VERI*FACTU.",
    footerLinks: { how: "Cómo funciona", pricing: "Precio", faq: "Preguntas", signIn: "Iniciar sesión" },
    footer: "© 2026 SINFISCA",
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
      name: "SINFISCA",
      price: "€8.99/month",
      items: ["Instant AI quiz with your forms", "Invoices, expenses and 303 / 130 guide in one place", "Your quarterly figures ready right away", "7 days free to try it, no card"],
    },
    compareNote: "SINFISCA is a guidance and management tool: it does not file your taxes and does not replace professional advice when your situation calls for it.",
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
    disclaimer: "SINFISCA is a management and guidance tool. It is not tax advice and not a VERI*FACTU system.",
    footerLinks: { how: "How it works", pricing: "Pricing", faq: "FAQ", signIn: "Sign in" },
    footer: "© 2026 SINFISCA",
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
      name: "SINFISCA",
      price: "8,99 €/mois",
      items: ["Quiz IA immédiat avec tes modèles", "Factures, dépenses et guide 303 / 130 au même endroit", "Tes chiffres du trimestre prêts tout de suite", "7 jours gratuits pour essayer, sans carte"],
    },
    compareNote: "SINFISCA est un outil d'orientation et de gestion : il ne dépose pas tes déclarations et ne remplace pas l'avis d'un professionnel quand ta situation le demande.",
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
    disclaimer: "SINFISCA est un outil de gestion et d'orientation. Ce n'est pas un conseil fiscal ni un système VERI*FACTU.",
    footerLinks: { how: "Comment ça marche", pricing: "Tarif", faq: "Questions", signIn: "Se connecter" },
    footer: "© 2026 SINFISCA",
  },
};


/* ---------- textes propres au visuel Wise (3 langues) ---------- */

type HeroCopy = {
  badgeNew: string;
  badge: string;
  titleLead: string;
  titleMark: string;
  titleEnd: string;
  step: string;
  question: string;
  euro: string;
  dollar: string;
  crypto: string;
  next: string;
  resKicker: string;
  resTitle: string;
  subs: [string, string, string];
  chipTitle: string;
  chipSub: string;
  trust: { b: string; s: string }[];
};

const HERO: Record<Lang, HeroCopy> = {
  es: {
    badgeNew: "Nuevo",
    badge: "Quiz IA de modelos de Hacienda en 1 minuto",
    titleLead: "Factura, controla tus gastos y ",
    titleMark: "sabe qué modelos",
    titleEnd: " presentar a Hacienda.",
    step: "Paso 1 de 6",
    question: "¿En qué divisa cobras tus facturas?",
    euro: "Euro (EUR)",
    dollar: "Dólar (USD) u otra divisa",
    crypto: "Cripto",
    next: "Siguiente",
    resKicker: "Resultado del quiz IA",
    resTitle: "Tus modelos este trimestre",
    subs: ["IVA trimestral", "IRPF trimestral", "Operaciones con la UE"],
    chipTitle: "Factura 2026-042 · 1.452,00 €",
    chipSub: "Estudio Norte S.L. · Cobrada",
    trust: [
      { b: "8,99 €/mes", s: "frente a 80–150 € de gestoría" },
      { b: "1 minuto", s: "para saber tus modelos" },
      { b: "100 % en EUR", s: "facturas listas para la AEAT" },
    ],
  },
  en: {
    badgeNew: "New",
    badge: "1-minute AI quiz for your Hacienda tax forms",
    titleLead: "Invoice, track your expenses and ",
    titleMark: "know which forms",
    titleEnd: " to file with Hacienda.",
    step: "Step 1 of 6",
    question: "Which currency do you get paid in?",
    euro: "Euro (EUR)",
    dollar: "Dollar (USD) or another currency",
    crypto: "Crypto",
    next: "Next",
    resKicker: "AI quiz result",
    resTitle: "Your forms this quarter",
    subs: ["Quarterly VAT", "Quarterly income tax (IRPF)", "EU transactions"],
    chipTitle: "Invoice 2026-042 · €1,452.00",
    chipSub: "Estudio Norte S.L. · Paid",
    trust: [
      { b: "€8.99/month", s: "vs €80–150 for an accountant" },
      { b: "1 minute", s: "to know your tax forms" },
      { b: "100% in EUR", s: "invoices ready for the AEAT" },
    ],
  },
  fr: {
    badgeNew: "Nouveau",
    badge: "Quiz IA des modèles Hacienda en 1 minute",
    titleLead: "Facture, suis tes dépenses et ",
    titleMark: "sache quels modèles",
    titleEnd: " déclarer à Hacienda.",
    step: "Étape 1 sur 6",
    question: "Dans quelle devise encaisses-tu tes factures ?",
    euro: "Euro (EUR)",
    dollar: "Dollar (USD) ou autre devise",
    crypto: "Crypto",
    next: "Suivant",
    resKicker: "Résultat du quiz IA",
    resTitle: "Tes modèles ce trimestre",
    subs: ["TVA trimestrielle", "IRPF trimestriel", "Opérations avec l'UE"],
    chipTitle: "Facture 2026-042 · 1 452,00 €",
    chipSub: "Estudio Norte S.L. · Payée",
    trust: [
      { b: "8,99 €/mois", s: "contre 80–150 € de gestoría" },
      { b: "1 minute", s: "pour connaître tes modèles" },
      { b: "100 % en EUR", s: "factures prêtes pour l'AEAT" },
    ],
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

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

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
      <path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9z" />
    </svg>
  );
}

function LangSwitch({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="inline-flex rounded-full bg-paper-2 p-[3px]" role="group" aria-label="ES / EN / FR">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => onChange(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-2 py-1 text-[11px] font-bold uppercase transition-colors sm:px-2.5 sm:text-[12.5px] ${
            lang === l ? "bg-forest text-white" : "text-muted hover:text-forest"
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
    <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label={`SINFISCA · ${sub}`}>
      <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-lime text-[17px] font-extrabold text-forest">S</span>
      <span className="whitespace-nowrap text-[1.1rem] font-extrabold tracking-[0.04em] text-forest max-[389px]:hidden sm:text-[1.2rem]">SINFISCA</span>
    </Link>
  );
}

/* ---------- hero mockup (quiz IA + résultat + facture EUR) ---------- */

function HeroMock({ m, h }: { m: Copy["mock"]; h: HeroCopy }) {
  const opts = [
    { e: "€", label: h.euro, sel: true },
    { e: "$", label: h.dollar, sel: false },
    { e: "₿", label: h.crypto, sel: false },
  ];
  return (
    <div className="relative mx-auto w-full max-w-[560px] pb-16 sm:pb-20 lg:h-[700px] lg:max-w-none lg:pb-0" aria-hidden>
      {/* forme vert clair inclinée */}
      <div className="absolute bottom-0 right-0 top-0 w-[92%] rotate-3 rounded-[32px] bg-lime-mist sm:rounded-[48px] lg:bottom-auto lg:-right-10 lg:-top-[10px] lg:h-[640px] lg:w-[600px]" />

      {/* carte Quiz IA */}
      <div className="relative z-10 mx-auto mt-4 w-[94%] rounded-[24px] border border-[#E6EBEE] bg-white p-5 shadow-[0_2px_6px_rgba(22,51,0,0.06),0_30px_60px_-24px_rgba(22,51,0,0.28)] sm:ml-[4%] sm:mr-0 sm:w-[400px] sm:max-w-[78%] sm:rounded-[28px] sm:p-6 lg:absolute lg:left-[30px] lg:top-[14px] lg:mt-0 lg:ml-0 lg:max-w-none">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-base font-extrabold text-forest">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-lime">
              <Sparkle className="h-[17px] w-[17px]" />
            </span>
            Quiz IA
          </div>
          <span className="text-[13px] font-bold text-muted">{h.step}</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-paper-2">
          <div className="h-full w-[16.6%] rounded-full bg-lime" />
        </div>
        <p className="mb-3.5 mt-5 text-[1.3rem] font-extrabold leading-[1.15] tracking-[-0.025em] text-forest sm:text-[22px]">{h.question}</p>
        <div className="space-y-[9px]">
          {opts.map((o) => (
            <div
              key={o.label}
              className={`flex items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-[15px] font-bold text-forest sm:text-[15.5px] ${
                o.sel ? "border-forest bg-[#F4FCEB]" : "border-[#E6EBEE] bg-white"
              }`}
            >
              <span className="w-[26px] text-center text-[19px]">{o.e}</span>
              <span className="min-w-0 truncate">{o.label}</span>
              <span
                className={`ml-auto grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-2 ${
                  o.sel ? "border-forest bg-forest text-lime" : "border-[#D3DBD6]"
                }`}
              >
                {o.sel ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                ) : null}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-end">
          <span className="inline-flex items-center gap-2 rounded-full bg-lime px-[22px] py-[11px] text-[15px] font-extrabold text-forest">
            {h.next} <Arrow className="h-[15px] w-[15px]" />
          </span>
        </div>
      </div>

      {/* carte résultat vert forêt */}
      <div className="relative z-20 -mt-6 ml-auto mr-1 w-[80%] max-w-[300px] rounded-[26px] bg-forest p-5 pb-[18px] text-white shadow-[0_30px_60px_-20px_rgba(22,51,0,0.45)] sm:-mt-[120px] sm:mr-0 lg:absolute lg:bottom-[22px] lg:right-[-10px] lg:mt-0 lg:mr-0 lg:w-[300px]">
        <div className="flex items-center gap-2 text-[13px] font-bold text-lime">
          <Sparkle className="h-3.5 w-3.5" /> {h.resKicker}
        </div>
        <p className="mt-1.5 text-[19px] font-extrabold tracking-[-0.02em]">{h.resTitle}</p>
        <div className="mt-2">
          {m.modelos.map((mo, i) => (
            <div key={mo.name} className="flex items-center justify-between gap-2 border-b border-white/10 py-2.5 text-[14.5px] font-bold last:border-b-0 last:pb-0.5">
              <span>
                {mo.name}
                <small className="mt-px block text-[12px] font-medium text-[#B9C9AE]">{h.subs[i]}</small>
              </span>
              <span className={`whitespace-nowrap rounded-full px-[9px] py-1 text-[11.5px] font-extrabold ${mo.kind === "req" ? "bg-lime text-forest" : "bg-white/[0.14] text-white"}`}>
                {mo.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* puce facture EUR */}
      <div className="absolute bottom-2 left-0 z-30 flex items-center gap-3 rounded-[20px] border border-[#E6EBEE] bg-white px-3.5 py-3 shadow-[0_16px_36px_-16px_rgba(22,51,0,0.3)] sm:bottom-4 sm:px-4 lg:bottom-[36px] lg:left-[-6px] lg:px-4">
        <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-xl bg-lime-mist text-[13px] font-extrabold text-forest">EUR</span>
        <span className="min-w-0">
          <b className="tabular block whitespace-nowrap text-sm font-extrabold text-forest">{h.chipTitle}</b>
          <span className="block whitespace-nowrap text-[12.5px] font-medium text-muted">{h.chipSub}</span>
        </span>
      </div>
    </div>
  );
}

function StepVisual({ i, c }: { i: number; c: Copy }) {
  const m = c.mock;
  if (i === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white p-3">
        <div className="flex items-center justify-between text-[10.5px] text-muted">
          <span className="flex items-center gap-1 font-bold text-forest"><Sparkle className="h-3 w-3" /> Quiz IA</span>
          <span className="tabular font-bold">5 / 7</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E8EFEA]"><div className="h-full w-[71%] rounded-full bg-lime" /></div>
        <div className="mt-2.5 space-y-1">
          {m.modelos.map((mo) => (
            <div key={mo.name} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-2 py-1 text-[11px]">
              <span className="font-bold text-forest">{mo.name}</span>
              <span className={`font-bold ${mo.kind === "req" ? "text-forest" : "text-muted"}`}>{mo.status}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (i === 1) {
    return (
      <div className="rounded-2xl border border-dashed border-forest/30 bg-white p-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-lime-mist text-forest">
            <Icon className="h-4 w-4">{FEATURE_ICONS[3]}</Icon>
          </span>
          <div className="min-w-0 flex-1 text-[11px]">
            <p className="truncate font-bold text-forest">factura-proveedor.pdf</p>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#E8EFEA]"><div className="h-full w-full rounded-full bg-lime" /></div>
          </div>
          <Check className="h-4 w-4 shrink-0 text-forest" />
        </div>
        <div className="mt-2.5 rounded-lg bg-surface px-2.5 py-2 text-[11px]">
          <div className="flex justify-between gap-2"><span className="truncate text-ink-soft">{m.invoiceNo}</span><span className="text-muted">{m.payMethodValue}</span></div>
          <div className="mt-1 flex justify-between font-bold text-forest"><span>{m.total}</span><span className="tabular">1.452,00 €</span></div>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-line bg-white p-3 text-[11px]">
      <div className="flex items-baseline justify-between">
        <span className="font-bold text-forest">{m.summary}</span>
        <span className="text-[10px] text-muted">{m.quarter}</span>
      </div>
      <div className="mt-2 space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-ink-soft">{m.income}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E8EFEA]"><span className="block h-full w-[88%] rounded-full bg-forest" /></span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-ink-soft">{m.expenses}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E8EFEA]"><span className="block h-full w-[26%] rounded-full bg-lime" /></span>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between rounded-lg bg-forest px-2.5 py-1.5 font-bold text-white">
        <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-lime" />{m.modelos[0].name} · {m.modelos[1].name}</span>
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
  const { isSignedIn } = useAuth();
  const panelLabel = lang === "fr" ? "Mon espace" : lang === "en" ? "Dashboard" : "Mi panel";
  const c = COPY[lang];
  const h = HERO[lang];

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-white text-forest">
      {/* header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1200px] items-center gap-2 px-4 sm:gap-3 md:h-[76px] md:px-8">
          <Brand sub={c.brandSub} />
          <nav className="ml-auto hidden items-center gap-[30px] text-[15px] font-semibold text-forest lg:flex">
            <a href="#como-funciona" className="transition-opacity hover:opacity-70">{c.nav.how}</a>
            <a href="#funciones" className="transition-opacity hover:opacity-70">{c.nav.features}</a>
            <a href="#precio" className="transition-opacity hover:opacity-70">{c.nav.pricing}</a>
            <a href="#faq" className="transition-opacity hover:opacity-70">{c.nav.faq}</a>
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-8 lg:gap-3">
            <LangSwitch lang={lang} onChange={change} />
            {isSignedIn ? (
              <Link href="/panel" className="rounded-full bg-lime px-3.5 py-2.5 text-[13px] font-bold text-forest transition-colors hover:bg-lime-hover sm:px-5 sm:text-[15px]">{panelLabel}</Link>
            ) : (<>
            <Link href="/sign-in" className="hidden rounded-full px-2 py-2.5 text-[15px] font-bold text-forest transition-opacity hover:opacity-70 sm:inline-flex">
              {c.nav.signIn}
            </Link>
            <Link href="/sign-up" className="rounded-full bg-lime px-3.5 py-2.5 text-[13px] font-bold text-forest transition-colors hover:bg-lime-hover sm:px-5 sm:text-[15px]">
              <span className="sm:hidden">{c.nav.startShort}</span>
              <span className="hidden sm:inline">{c.nav.start}</span>
            </Link>
            </>)}
          </div>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="mx-auto grid max-w-[1200px] items-start gap-12 px-4 pb-16 pt-8 md:px-8 md:pt-12 lg:grid-cols-[560px_1fr] lg:gap-10 lg:pb-20 lg:pt-[60px]">
          <div className="min-w-0">
            <Link
              href="/sign-up"
              className="inline-flex max-w-full items-center gap-2 rounded-full bg-lime-mist py-[7px] pl-2 pr-3.5 text-[13px] font-bold text-forest transition-colors hover:bg-[#DFF6C9] sm:text-[13.5px]"
            >
              <b className="rounded-full bg-forest px-[9px] py-0.5 text-[12px] font-bold text-lime">{h.badgeNew}</b>
              <span className="min-w-0">{h.badge}</span>
            </Link>
            <h1 className="mt-[22px] text-[2.35rem] font-extrabold leading-[1.3] tracking-[-0.035em] text-forest sm:text-5xl sm:leading-[1.28] lg:text-[54px]">
              {h.titleLead}
              <mark className="hl-lime">{h.titleMark}</mark>
              {h.titleEnd}
            </h1>
            <p className="mt-[22px] max-w-xl text-base font-medium leading-[1.55] text-[#3F5236] md:text-lg">{c.subtitle}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/sign-up"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-lime px-[26px] py-[15px] text-base font-bold text-forest transition-colors hover:bg-lime-hover"
              >
                {c.ctaQuiz}
                <Arrow className="h-[15px] w-[15px]" />
              </Link>
              <Link
                href="/sign-in"
                className="inline-flex items-center justify-center rounded-full border-2 border-forest bg-white px-6 py-[13px] text-base font-bold text-forest transition-colors hover:bg-lime-mist"
              >
                {c.signIn}
              </Link>
            </div>
            <p className="mt-3.5 text-[13.5px] font-medium text-muted">{c.trialNote}</p>
            <div className="mt-[34px] flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-muted">
              <span>{c.payWith}</span>
              {c.payments.map((p) => (
                <span key={p} className="rounded-full bg-paper-2 px-[13px] py-1.5 font-bold text-forest">{p}</span>
              ))}
              <span className="rounded-full border-[1.5px] border-dashed border-[#B9C4B2] bg-white px-[13px] py-[5px] font-bold text-muted">+ {c.cryptoTag}</span>
            </div>
            <div className="mt-[34px] grid grid-cols-3 gap-2 sm:gap-3">
              {h.trust.map((t) => (
                <div key={t.b} className="rounded-[18px] bg-paper-2 px-3 py-3 sm:px-4">
                  <b className="tabular block text-base font-extrabold tracking-[-0.02em] text-forest sm:text-xl">{t.b}</b>
                  <span className="mt-0.5 block text-[11.5px] font-medium leading-snug text-muted sm:text-[12.5px]">{t.s}</span>
                </div>
              ))}
            </div>
          </div>
          <HeroMock m={c.mock} h={h} />
        </section>

        {/* audience band */}
        <section className="mx-auto max-w-[1200px] px-4 md:px-8">
          <div className="grid gap-6 rounded-[28px] bg-paper-2 px-5 py-7 md:grid-cols-[auto_1fr] md:items-center md:gap-10 md:px-8">
            <p className="text-xl font-extrabold leading-tight tracking-[-0.02em] text-forest md:max-w-[12rem]">{c.audienceTitle}</p>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {c.sectors.map((s) => (
                  <span key={s} className="rounded-full bg-lime-mist px-3.5 py-1.5 text-sm font-bold text-forest">{s}</span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="mr-1 text-xs font-semibold text-muted">{c.paymentsLabel}</span>
                {["Transferencia SEPA", "Stripe", "PayPal", "Wise", c.cardLabel].map((p) => (
                  <span key={p} className="rounded-full bg-white px-3 py-1 text-[13px] font-bold text-forest">{p}</span>
                ))}
                <span className="rounded-full border-[1.5px] border-dashed border-[#B9C4B2] px-3 py-[3px] text-[13px] font-bold text-muted">
                  {c.cryptoLabel} · {c.optional.toLowerCase()}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* how it works */}
        <section id="como-funciona" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-20 md:px-8 md:py-24">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-forest md:text-[2.6rem]">{c.howTitle}</h2>
            <p className="mt-3 text-base font-medium text-ink-soft">{c.howSub}</p>
          </div>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {c.steps.map((s, i) => (
              <li key={s.title} className="relative flex flex-col rounded-[28px] bg-paper-2 p-6">
                <div className="flex items-center gap-3">
                  <span className="tabular grid h-11 w-11 place-items-center rounded-full bg-lime text-base font-extrabold text-forest">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span aria-hidden className="h-px flex-1 bg-line-strong" />
                </div>
                <h3 className="mt-5 text-[1.35rem] font-extrabold leading-snug tracking-[-0.02em] text-forest">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.body}</p>
                <div className="mt-5 md:mt-auto md:pt-5">
                  <StepVisual i={i} c={c} />
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* comparison */}
        <section className="mx-auto max-w-[1200px] px-4 pb-20 md:px-8 md:pb-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-forest md:text-[2.6rem]">{c.compareTitle}</h2>
            <p className="mt-3 text-base font-medium text-ink-soft">{c.compareSub}</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <div className="rounded-[28px] bg-paper-2 p-6 md:p-8">
              <p className="text-sm font-bold text-ink-soft">{c.gestoria.name}</p>
              <p className="tabular mt-2 text-4xl font-extrabold tracking-[-0.03em] text-ink-soft">{c.gestoria.price}</p>
              <ul className="mt-6 space-y-3 text-sm text-ink-soft">
                {c.gestoria.items.map((x) => (
                  <li key={x} className="flex gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest/[0.08] text-muted"><Cross className="h-3 w-3" /></span>
                    <span>{x}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative overflow-hidden rounded-[28px] bg-forest p-6 text-white md:p-8">
              <div className="relative flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-lime">{c.ours.name}</p>
                <span className="rounded-full bg-lime px-2.5 py-1 text-[11px] font-extrabold text-forest">{c.trial}</span>
              </div>
              <p className="tabular relative mt-2 text-4xl font-extrabold tracking-[-0.03em]">{c.ours.price}</p>
              <ul className="relative mt-6 space-y-3 text-sm">
                {c.ours.items.map((x) => (
                  <li key={x} className="flex gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime text-forest"><Check className="h-3 w-3" /></span>
                    <span>{x}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mx-auto mt-5 max-w-3xl text-center text-xs leading-relaxed text-muted">{c.compareNote}</p>
        </section>

        {/* features */}
        <section id="funciones" className="scroll-mt-20">
          <div className="mx-auto max-w-[1200px] px-4 md:px-8">
            <div className="rounded-[32px] bg-surface px-5 py-14 sm:px-8 md:py-20">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-forest md:text-[2.6rem]">{c.featuresTitle}</h2>
                <p className="mt-3 text-base font-medium text-ink-soft">{c.featuresSub}</p>
              </div>
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {c.features.map((f, i) => (
                  <article key={f.title} className="relative rounded-[24px] border border-line bg-white p-6 transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className={`grid h-11 w-11 place-items-center rounded-2xl ${i === 0 ? "bg-forest text-lime" : "bg-lime-mist text-forest"}`}>
                        <Icon className="h-5 w-5">{FEATURE_ICONS[i]}</Icon>
                      </span>
                      {i === 5 && <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-bold text-muted">{c.optional}</span>}
                    </div>
                    <h3 className="mt-5 text-xl font-extrabold leading-snug tracking-[-0.02em] text-forest">{f.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.body}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* pricing */}
        <section id="precio" className="relative mx-auto max-w-[1200px] scroll-mt-20 px-4 py-20 md:px-8 md:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-forest md:text-[2.6rem]">{c.pricingTitle}</h2>
            <p className="mt-3 text-base font-medium text-ink-soft">{c.pricingSub}</p>
          </div>
          <div className="relative mx-auto mt-10 max-w-lg overflow-hidden rounded-[32px] border border-line bg-white p-7 shadow-[0_2px_6px_rgba(22,51,0,0.05),0_30px_60px_-30px_rgba(22,51,0,0.25)] sm:p-9">
            <div aria-hidden className="absolute inset-x-0 top-0 h-2 bg-lime" />
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-mist px-3 py-1 text-xs font-bold text-forest">
                <Check className="h-3.5 w-3.5" />
                {c.trial}
              </span>
              <p className="tabular mt-5 text-6xl font-extrabold leading-none tracking-[-0.04em] text-forest">
                {c.price}
                <span className="ml-1.5 text-lg font-semibold tracking-normal text-muted">{c.perMonth}</span>
              </p>
              <p className="mt-3 text-sm text-ink-soft">{c.cancel}</p>
            </div>
            <ul className="mt-7 space-y-2.5 border-t border-line pt-6 text-sm text-ink-soft">
              {c.included.map((x) => (
                <li key={x} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime text-forest"><Check className="h-3 w-3" /></span>
                  <span>{x}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/sign-up"
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-lime px-5 py-3.5 text-[15px] font-bold text-forest transition-colors hover:bg-lime-hover"
            >
              {c.pricingCta}
              <Arrow className="h-[15px] w-[15px]" />
            </Link>
            <p className="mt-3 text-center text-xs text-muted">{c.trialBody}</p>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pb-20 md:px-8 md:pb-24">
          <h2 className="text-center text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-forest md:text-[2.6rem]">{c.faqTitle}</h2>
          <div className="mt-8 space-y-3">
            {c.faq.map((f) => (
              <details key={f.q} className="group rounded-[20px] bg-paper-2 px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-forest [&::-webkit-details-marker]:hidden">
                  <span>{f.q}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-forest transition-transform group-open:rotate-45">
                    <Icon className="h-3.5 w-3.5"><path d="M12 5v14M5 12h14" /></Icon>
                  </span>
                </summary>
                <p className="mt-3 pr-10 text-sm leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* final cta */}
        <section className="mx-auto max-w-[1200px] px-4 pb-20 md:px-8">
          <div className="relative overflow-hidden rounded-[32px] bg-forest px-6 py-12 text-center text-white md:px-12 md:py-16">
            <h2 className="relative mx-auto max-w-2xl text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] md:text-[2.6rem]">{c.finalTitle}</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-sm font-medium text-[#C9D8BE] md:text-base">{c.finalBody}</p>
            <div className="relative mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 rounded-full bg-lime px-6 py-3.5 text-[15px] font-bold text-forest transition-colors hover:bg-lime-hover">
                {c.ctaQuiz}
                <Arrow className="h-[15px] w-[15px]" />
              </Link>
              <Link href="/sign-in" className="inline-flex items-center justify-center rounded-full border-2 border-white/40 px-6 py-[13px] text-[15px] font-bold text-white transition-colors hover:bg-white/10">
                {c.signIn}
              </Link>
            </div>
            <p className="relative mt-4 text-xs font-medium text-[#B9C9AE]">{c.trialNote}</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between md:px-8">
          <div className="max-w-md">
            <Brand sub={c.brandSub} />
            <p className="mt-4 text-xs leading-relaxed text-muted">{c.disclaimer}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold text-forest">
            <a href="#como-funciona" className="hover:opacity-70">{c.footerLinks.how}</a>
            <a href="#precio" className="hover:opacity-70">{c.footerLinks.pricing}</a>
            <a href="#faq" className="hover:opacity-70">{c.footerLinks.faq}</a>
            <Link href="/sign-in" className="hover:opacity-70">{c.footerLinks.signIn}</Link>
          </div>
        </div>
        <div className="mx-auto max-w-[1200px] px-4 pb-8 text-xs text-muted md:px-8">{c.footer}</div>
      </footer>
    </div>
  );
}
