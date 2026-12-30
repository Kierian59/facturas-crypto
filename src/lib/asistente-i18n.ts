import type { Locale } from "./i18n";
import type { QuizStepId } from "./tax-quiz";
import type { ActivityKind, ActivityStart, ClientZone, Currency, EsBusinessShare, EsClientType, ForeignExpenses, IrpfRate, ModeloId, Over50k, YesNo } from "./tax-quiz";

type Opt<T extends string> = { value: T; label: string; hint?: string };

export type AsistenteCopy = {
  kicker: string;
  title: string;
  intro: string;
  disclaimerTitle: string;
  disclaimer: string;
  quizTitle: string;
  stepOf: (n: number, total: number) => string;
  back: string;
  next: string;
  seeResults: string;
  redo: string;
  editAnswers: string;
  multiHint: string;
  suggested: string;
  useSuggestion: string;
  questions: Record<QuizStepId, { title: string; help?: string }>;
  currencyOpts: Opt<Currency>[];
  chipsNoCrypto: string[];
  clientOpts: Opt<ClientZone>[];
  yesNo: Opt<YesNo>[];
  irpfOpts: Opt<IrpfRate>[];
  activityOpts: Opt<ActivityKind>[];
  esClientTypeOpts: Opt<EsClientType>[];
  esBusinessShareOpts: Opt<EsBusinessShare>[];
  activityStartOpts: Opt<ActivityStart>[];
  irpfTitle: string;
  seeDetails: string;
  hideDetails: string;
  nextDeadline: string;
  amtEstimate: string;
  amtEstimateLabel: string;
  amtRefund: string;
  amtNoPayment: string;
  amtNoData: string;
  amtDepends: string;
  amt130Review: string;
  amt130ReviewNote: string;
  amtQuarterTotal: string;
  amtRefundNote: (v: string) => string;
  amt100Advanced: string;
  amt100Paid130: string;
  amt100Withheld: string;
  amt100Note: string;
  foreignOpts: Opt<ForeignExpenses>[];
  over50kOpts: Opt<Over50k>[];
  resultsTitle: string;
  quarterly: string;
  annual: string;
  obligatorio: string;
  revisar: string;
  deadline: string;
  casillas: string;
  casillasNote: string;
  official: string;
  why: string;
  names: Record<ModeloId, string>;
  deadlines: Record<ModeloId, string>;
  reasons: Record<string, string>;
  notes: Record<string, string>;
  notesTitle: string;
  figuresTitle: string;
  figuresQuarter: string;
  figuresYear: string;
  figCobrado: string;
  figGastos: string;
  figRcUe: string;
  figRcNoUe: string;
  fig130: string;
  fig130Ingresos: string;
  fig130Gastos: string;
  fig130Cuota: string;
  figCryptoAirdrops: string;
  figCryptoSales: string;
  figuresEmpty: string;
  figuresLinks: { gastos: string; cripto: string; panel: string };
  chatTitle: string;
  chatIntro: string;
  chatPlaceholder: string;
  chatSend: string;
  chatThinking: string;
  chips: string[];
  chatUnavailable: string;
  chatError: string;
  chatPaywall: string;
  chatPaywallCta: string;
  chatContextQuiz: string;
  chatContextNoQuiz: string;
  chatClear: string;
  ayudaCalloutTitle: string;
  ayudaCalloutBody: string;
  ayudaCalloutCta: string;
  dashCallout: string;
  welcomeTitle: string;
  welcomeBody: string;
  welcomeSkip: string;
  welcomeDoneTitle: string;
  welcomeDoneBody: string;
  welcomeGoPanel: string;
  welcomeSkipShort: string;
  suggestedBadge: string;
  chatDirect: string;
  disclaimerShort: string;
};

const es: AsistenteCopy = {
  kicker: "Asistente fiscal",
  title: "Quiz de modelos Hacienda",
  intro: "Responde 7 preguntas rápidas y te decimos qué modelos te toca presentar, por qué, cuándo y con tus cifras de la app. Después puedes preguntar tus dudas al asistente IA.",
  disclaimerTitle: "Herramienta de orientación",
  disclaimer: "Este asistente es una herramienta de orientación general. No es asesoramiento fiscal oficial y no sustituye tu responsabilidad como contribuyente ante la AEAT. Comprueba siempre los modelos, casillas y plazos en la sede de la AEAT.",
  quizTitle: "Quiz de modelos",
  stepOf: (n, t) => `Paso ${n} de ${t}`,
  back: "Atrás",
  next: "Siguiente",
  seeResults: "Ver mis modelos",
  redo: "Rehacer quiz",
  editAnswers: "Cambiar respuestas",
  multiHint: "Puedes marcar varias opciones.",
  suggested: "Según tus datos en la app",
  useSuggestion: "Usar esta sugerencia",
  questions: {
    currencies: { title: "¿En qué divisa cobras tus facturas?", help: "Puedes marcar varias opciones." },
    clients: { title: "¿Dónde están tus clientes?", help: "Cuenta los clientes a los que has facturado este año." },
    retention70: { title: "¿Cómo aplicas el IRPF en tus facturas?", help: "Elige el tipo de retención que aparece en tus facturas." },
    activity: { title: "¿Qué vendes como autónomo: tu trabajo o productos?", help: "Hacienda no trata igual a quien vende un servicio que a quien vende productos o tiene un local. Elige lo que más se parece a tu caso." },
    esClientType: { title: "¿A quién vendes o facturas en España?", help: "Por ejemplo, una empresa, una tienda u otro autónomo; o personas que compran para ellas mismas." },
    esBusinessShare: { title: "¿Qué parte de lo que cobras viene de empresas o autónomos en España?", help: "Piensa en todo lo que has cobrado este año, incluidos clientes extranjeros y particulares." },
    activityStart: { title: "¿Cuándo empezaste como autónomo?", help: "Cuenta desde que te diste de alta en Hacienda." },
    foreignExpenses: { title: "¿Tienes gastos con proveedores extranjeros (SaaS, servidores, herramientas)?", help: "Por ejemplo, suscripciones a herramientas online facturadas desde Irlanda, EE. UU., etc." },
    rent: { title: "¿Alquilas una oficina o local comercial con retención?", help: "Si el casero es empresa o profesional, normalmente te retiene el IRPF del alquiler." },
    staff: { title: "¿Tienes empleados o pagas a profesionales españoles con retención de IRPF?", help: "Por ejemplo, nóminas o facturas de un gestor con retención." },
    crypto: { title: "¿Has vendido o intercambiado criptos (swaps, paso a EUR, trading) o recibido airdrops / staking este año?" },
    over50k: { title: "¿Tus criptos en exchanges o custodios extranjeros superan 50.000 € al 31 de diciembre?", help: "Suma todas tus monedas guardadas en exchanges o custodios de fuera de España." },
  },
  currencyOpts: [
    { value: "eur", label: "Euro (EUR)", hint: "Transferencia, tarjeta, Stripe, Bizum…" },
    { value: "usd", label: "Dólar (USD) u otra divisa", hint: "Wise, PayPal, Stripe…" },
    { value: "crypto", label: "Cripto", hint: "USDC, USDT, SOL, BTC…" },
  ],
  clientOpts: [
    { value: "ES", label: "España" },
    { value: "UE", label: "Otros países de la UE" },
    { value: "NOUE", label: "Fuera de la UE", hint: "EE. UU., Reino Unido, Dubái…" },
  ],
  yesNo: [{ value: "yes", label: "Sí" }, { value: "no", label: "No" }],
  irpfOpts: [
    { value: "0", label: "Sin retención (0 %)", hint: "Modelo 130 obligatorio (20 % trimestral sobre beneficio)" },
    { value: "7", label: "7 % (nuevo autónomo)", hint: "Sin Modelo 130 si >70 % de tus facturas llevan retención" },
    { value: "15", label: "15 % (retención general)", hint: "Sin Modelo 130 si >70 % de tus facturas llevan retención" },
  ],
  foreignOpts: [
    { value: "none", label: "Ninguno" },
    { value: "ue", label: "Solo UE" },
    { value: "noue", label: "Solo fuera de la UE" },
    { value: "both", label: "Ambos: UE y fuera de la UE" },
  ],
  over50kOpts: [{ value: "yes", label: "Sí" }, { value: "no", label: "No" }, { value: "unsure", label: "No estoy seguro" }],
  irpfTitle: "Cómo pagas tu IRPF",
  seeDetails: "Ver detalles",
  hideDetails: "Ocultar detalles",
  nextDeadline: "Próximo plazo",
  amtEstimate: "Estimación",
  amtEstimateLabel: "Estimación orientativa con tus datos en SINFISCA",
  amtRefund: "a compensar o devolver",
  amtNoPayment: "Sin pago",
  amtNoData: "Sin datos todavía",
  amtDepends: "Depende de lo retenido",
  amt130Review: "Normalmente sin pago (revísalo)",
  amt130ReviewNote: "No incluye el Modelo 130: normalmente no te corresponde.",
  amtQuarterTotal: "Total estimado del trimestre",
  amtRefundNote: (v: string) => `El 303 sale a compensar o devolver (${v}); no se resta del total.`,
  amt100Advanced: "Ya adelantado este año",
  amt100Paid130: "Modelo 130",
  amt100Withheld: "descontado por tus clientes",
  amt100Note: "El importe final depende de tu declaración de la Renta.",
  activityOpts: [
    { value: "professional", label: "Vendo mi trabajo o mis conocimientos", hint: "Un servicio que haces tú. Por ejemplo: diseño, programación, marketing, consultoría, traducción, fotografía, clases…" },
    { value: "business", label: "Vendo productos o tengo un negocio con local", hint: "Por ejemplo: tienda (también online), bar, restaurante, taller, peluquería, transporte…" },
    { value: "unsure", label: "No lo sé", hint: "Te mostraremos qué revisar con tu asesor." },
  ],
  esClientTypeOpts: [
    { value: "businesses", label: "A empresas o autónomos", hint: "Por ejemplo: una agencia, una tienda, otro freelance con su empresa…" },
    { value: "individuals", label: "A particulares", hint: "Personas que te pagan para ellas mismas, no para un negocio." },
    { value: "both", label: "A ambos" },
    { value: "unsure", label: "No lo sé" },
  ],
  esBusinessShareOpts: [
    { value: "most", label: "Casi todo (más del 70 %)" },
    { value: "some", label: "Solo una parte (menos del 70 %)" },
    { value: "unsure", label: "No lo sé" },
  ],
  activityStartOpts: [
    { value: "recent", label: "Este año o en los dos años anteriores" },
    { value: "older", label: "Hace más de dos años" },
    { value: "unsure", label: "No lo sé" },
  ],
  resultsTitle: "Tu plan de modelos",
  quarterly: "Modelos trimestrales",
  annual: "Modelos anuales",
  obligatorio: "Obligatorio",
  revisar: "Opcional o revisar",
  deadline: "Plazo",
  casillas: "Casillas habituales",
  casillasNote: "Casillas habituales según la guía; confírmalas en la sede de la AEAT.",
  official: "Página oficial AEAT",
  why: "Por qué te aplica",
  names: {
    "303": "Modelo 303 · IVA",
    "130": "Modelo 130 · Pago fraccionado IRPF",
    "349": "Modelo 349 · Operaciones intracomunitarias",
    "111": "Modelo 111 · Retenciones de trabajo y profesionales",
    "115": "Modelo 115 · Retenciones de alquileres",
    "390": "Modelo 390 · Resumen anual del IVA",
    "100": "Modelo 100 · Renta",
    "721": "Modelo 721 · Cripto en el extranjero",
    "180": "Modelo 180 · Resumen anual de retenciones de alquileres",
    "190": "Modelo 190 · Resumen anual de retenciones",
  },
  deadlines: {
    "303": "1T: 1–20 abril · 2T: 1–20 julio · 3T: 1–20 octubre · 4T: 1–30 enero (antes si domicilias el pago)",
    "130": "Mismos plazos que el 303: 1–20 abril, julio y octubre, y 1–30 enero",
    "349": "Normalmente trimestral, mismos plazos que el 303; mensual si superas el umbral de operaciones intracomunitarias",
    "111": "Mismos plazos trimestrales que el 303",
    "115": "Mismos plazos trimestrales que el 303",
    "390": "Del 1 al 30 de enero del año siguiente",
    "100": "Campaña de la Renta en primavera del año siguiente (abril – junio)",
    "721": "Del 1 de enero al 31 de marzo del año siguiente",
    "180": "Enero del año siguiente",
    "190": "Enero del año siguiente",
  },
  reasons: {
    "303_base": "Como autónomo con actividad, presentas el 303 cada trimestre con tus ventas y tus gastos, aunque tus ventas no lleven IVA.",
    "303_noue_clients": "Tus servicios a empresas fuera de la UE no llevan IVA (no sujetos, art. 69.Uno.1º), pero se declaran en la casilla 120.",
    "303_eu_clients": "Tus servicios a empresas de otro país de la UE van en la casilla 59 y normalmente también en el modelo 349.",
    "303_es_clients": "Tus facturas a clientes en España llevan IVA español, que declaras como IVA devengado (casillas 07 a 09 para el 21 %).",
    "303_eu_expenses": "Los gastos con proveedores de la UE sin IVA se autoliquidan por inversión del sujeto pasivo: devengado en 10 y 11, deducible en 36 y 37.",
    "303_noue_expenses": "Los gastos con proveedores de fuera de la UE sin IVA se autoliquidan: devengado en 12 y 13, deducible en 28 y 29.",
    "303_exempt": "",
    "130_required": "Pagas tu IRPF cada trimestre con este modelo: 20 % del beneficio acumulado desde el 1 de enero.",
    "130_required_none": "Tus clientes no te descuentan IRPF de la factura, así que lo pagas tú cada trimestre con este modelo: 20 % del beneficio acumulado desde el 1 de enero.",
    "130_required_some": "Solo una parte de tus ingresos lleva el descuento de IRPF que hace tu cliente (menos del 70 %), así que también pagas cada trimestre con este modelo: 20 % del beneficio acumulado desde el 1 de enero.",
    "130_exempt": "Si el 70 % o más de tus ingresos del año anterior llevaron el descuento de IRPF que hace tu cliente, normalmente no tienes que presentar el 130. Revísalo si empezaste la actividad este año.",
    "349_eu_clients": "Facturas servicios a empresas de otros países de la UE: son operaciones intracomunitarias que se informan en el 349.",
    "349_eu_expenses": "Compras servicios a proveedores de otros países de la UE: también se informan en el 349.",
    "111_staff": "Retienes IRPF a empleados o a profesionales: ingresas esas retenciones con el 111.",
    "115_rent": "Retienes IRPF en el alquiler de tu oficina o local: ingresas esa retención con el 115.",
    "390_base": "Resumen anual del IVA: recoge lo declarado en los 303 del año. Hay casos en los que no hay que presentarlo; compruébalo en la sede.",
    "100_activity": "Cada año declaras en la Renta los ingresos y gastos de tu actividad, incluida la crypto cobrada por su valor en euros.",
    "100_crypto": "Tus ventas, swaps, airdrops o staking se declaran en la Renta: airdrops como ganancia en base general; ventas y swaps como ganancia o pérdida en base del ahorro (FIFO).",
    "721_yes": "Si a 31 de diciembre tienes más de 50.000 € en crypto custodiada en el extranjero, presentas esta declaración informativa.",
    "721_unsure": "Revisa el valor en euros de tus criptos en exchanges o custodios extranjeros a 31 de diciembre. La crypto en un monedero propio no se cuenta según la DGT.",
    "180_rent": "Resumen anual de las retenciones de alquiler declaradas en los 115.",
    "190_staff": "Resumen anual de las retenciones declaradas en los 111.",
  },
  notes: {
    "303_exempt": "Algunas actividades exentas de IVA (por ejemplo, ciertas actividades sanitarias o de enseñanza) no presentan el 303 ni el 390.",
    "349_roi": "Para operar con empresas de la UE normalmente necesitas estar inscrito en el ROI (NIF-IVA).",
    "fx_usd": "Cobros en dólares u otra divisa: conviértelos a euros al tipo de cambio del BCE del día de emisión o de cobro, y declara el importe en euros.",
  },
  notesTitle: "A tener en cuenta",
  figuresTitle: "Tus cifras en SINFISCA",
  figuresQuarter: "Trimestre",
  figuresYear: "Año",
  figCobrado: "Cobrado (facturas cobradas, en EUR)",
  figGastos: "Gastos deducibles",
  figRcUe: "Gastos con inversión del sujeto pasivo · proveedores UE",
  figRcNoUe: "Gastos con inversión del sujeto pasivo · fuera de la UE",
  fig130: "Estimación modelo 130 (acumulado, 20 %)",
  fig130Ingresos: "Ingresos acumulados (casilla 01)",
  fig130Gastos: "Gastos acumulados (casilla 02)",
  fig130Cuota: "20 % del rendimiento (casilla 04)",
  figCryptoAirdrops: "Airdrops (base general)",
  figCryptoSales: "Ventas y swaps (base del ahorro)",
  figuresEmpty: "Todavía no hay datos registrados para este periodo.",
  figuresLinks: { gastos: "Ver Gastos", cripto: "Ver Cripto", panel: "Ver el Panel" },
  chatTitle: "Pregunta al asistente IA",
  chatIntro: "Pregunta tus dudas sobre tus modelos. El asistente conoce tus respuestas del quiz y tus cifras.",
  chatPlaceholder: "Escribe tu pregunta…",
  chatSend: "Enviar",
  chatThinking: "Pensando…",
  chips: [
    "¿Dónde pongo una factura a EE. UU. en el 303?",
    "¿Cómo declaro un gasto de un SaaS extranjero?",
    "¿Debo declarar si no he pasado mis USDC a euros?",
    "¿Qué documentos guardo para el trimestre?",
  ],
  chipsNoCrypto: [
    "¿Dónde pongo una factura a EE. UU. en el 303?",
    "¿Cómo declaro un gasto de un SaaS extranjero?",
    "¿Cómo declaro una factura cobrada en dólares?",
    "¿Qué documentos guardo para el trimestre?",
  ],
  chatUnavailable: "El chat con IA todavía no está activado (falta activar Vercel AI Gateway en el proyecto). El quiz y tu plan de modelos funcionan igualmente.",
  chatError: "No se ha podido obtener respuesta. Inténtalo de nuevo en un momento.",
  chatPaywall: "Tu prueba ha terminado. Suscríbete para usar el asistente IA.",
  chatPaywallCta: "Ver suscripción",
  chatContextQuiz: "Respuestas según tu quiz",
  chatContextNoQuiz: "Termina el quiz para que el asistente tenga en cuenta tus modelos.",
  chatClear: "Borrar conversación",
  ayudaCalloutTitle: "¿Qué modelos tengo que presentar?",
  ayudaCalloutBody: "Haz el quiz de 7 preguntas: te dice qué modelos trimestrales y anuales te tocan, con plazos, casillas y tus cifras. Luego puedes preguntar tus dudas al asistente IA.",
  ayudaCalloutCta: "Abrir el asistente fiscal →",
  dashCallout: "¿Qué modelos te toca presentar? Haz el quiz del asistente fiscal →",
  welcomeTitle: "¡Bienvenido/a a SINFISCA!",
  welcomeBody: "Paso 1: responde 7 preguntas (1 min) para saber exactamente qué modelos de Hacienda necesitas.",
  welcomeSkip: "Saltar e ir al panel",
  welcomeSkipShort: "Saltar",
  suggestedBadge: "Sugerido",
  chatDirect: "¿Prefieres preguntar directo a la IA?",
  disclaimerShort: "Herramienta de orientación general, no asesoramiento fiscal oficial. Comprueba siempre en la sede de la AEAT.",
  welcomeDoneTitle: "¡Listo! Ya sabes qué modelos te tocan.",
  welcomeDoneBody: "Siguiente paso: configura tus datos si aún no lo has hecho y crea tu primera factura.",
  welcomeGoPanel: "Ir a mi panel y crear mi primera factura",
};

const fr: AsistenteCopy = {
  kicker: "Assistant fiscal",
  title: "Quiz des modèles Hacienda",
  intro: "Réponds à 7 questions rapides et on te dit quels modèles tu dois déposer, pourquoi, quand, avec tes chiffres de l'app. Ensuite, tu peux poser tes questions à l'assistant IA.",
  disclaimerTitle: "Outil d'orientation",
  disclaimer: "Cet assistant est un outil d'orientation générale. Ce n'est pas un conseil fiscal officiel et il ne remplace pas ta responsabilité de contribuable devant l'AEAT. Vérifie toujours les modèles, cases et délais sur le site de l'AEAT.",
  quizTitle: "Quiz des modèles",
  stepOf: (n, t) => `Étape ${n} sur ${t}`,
  back: "Retour",
  next: "Suivant",
  seeResults: "Voir mes modèles",
  redo: "Refaire le quiz",
  editAnswers: "Modifier mes réponses",
  multiHint: "Tu peux cocher plusieurs options.",
  suggested: "D'après tes données dans l'app",
  useSuggestion: "Utiliser cette suggestion",
  questions: {
    currencies: { title: "En quelle devise reçois-tu tes paiements ?", help: "Tu peux choisir plusieurs options." },
    clients: { title: "Où sont tes clients ?", help: "Compte les clients à qui tu as facturé cette année." },
    retention70: { title: "Comment appliques-tu l'IRPF sur tes factures ?", help: "Choisis le type de retenue qui figure sur tes factures." },
    activity: { title: "Que vends-tu comme autónomo : ton travail ou des produits ?", help: "Hacienda ne traite pas de la même façon un service et la vente de produits ou un commerce avec local. Choisis ce qui ressemble le plus à ton cas." },
    esClientType: { title: "À qui vends-tu ou factures-tu en Espagne ?", help: "Par exemple une entreprise, un commerce ou un autre autónomo ; ou des personnes qui achètent pour elles-mêmes." },
    esBusinessShare: { title: "Quelle part de ce que tu encaisses vient d'entreprises ou d'autónomos en Espagne ?", help: "Pense à tout ce que tu as encaissé cette année, clients étrangers et particuliers compris." },
    activityStart: { title: "Quand as-tu commencé comme autónomo ?", help: "Compte à partir de ton inscription à Hacienda." },
    foreignExpenses: { title: "As-tu des dépenses chez des fournisseurs étrangers (SaaS, serveurs, outils) ?", help: "Par exemple, des abonnements à des outils en ligne facturés depuis l'Irlande, les États-Unis, etc." },
    rent: { title: "Loues-tu un bureau ou un local commercial avec retenue ?", help: "Si le bailleur est une entreprise ou un professionnel, il retient en général l'IRPF sur le loyer." },
    staff: { title: "As-tu des salariés ou paies-tu des professionnels espagnols avec retenue IRPF ?", help: "Par exemple, des salaires ou la facture d'un gestor avec retenue." },
    crypto: { title: "As-tu vendu ou échangé des cryptos (swaps, passage en EUR, trading) ou reçu des airdrops / du staking cette année ?" },
    over50k: { title: "Tes cryptos sur des exchanges ou dépositaires étrangers dépassent-elles 50 000 € au 31 décembre ?", help: "Additionne toutes tes cryptos gardées sur des exchanges ou dépositaires hors d'Espagne." },
  },
  currencyOpts: [
    { value: "eur", label: "Euro (EUR)", hint: "Virement, carte, Stripe, Bizum…" },
    { value: "usd", label: "Dollar (USD) ou autre devise", hint: "Wise, PayPal, Stripe…" },
    { value: "crypto", label: "Crypto", hint: "USDC, USDT, SOL, BTC…" },
  ],
  clientOpts: [
    { value: "ES", label: "Espagne" },
    { value: "UE", label: "Autres pays de l'UE" },
    { value: "NOUE", label: "Hors UE", hint: "États-Unis, Royaume-Uni, Dubaï…" },
  ],
  yesNo: [{ value: "yes", label: "Oui" }, { value: "no", label: "Non" }],
  irpfOpts: [
    { value: "0", label: "Sans retenue (0 %)", hint: "Modelo 130 obligatoire (20 % trimestriel sur bénéfice)" },
    { value: "7", label: "7 % (nouvel autónomo)", hint: "Dispensé de Modelo 130 si >70 % des factures ont retenue" },
    { value: "15", label: "15 % (retenue générale)", hint: "Dispensé de Modelo 130 si >70 % des factures ont retenue" },
  ],
  foreignOpts: [
    { value: "none", label: "Aucun" },
    { value: "ue", label: "UE seulement" },
    { value: "noue", label: "Hors UE seulement" },
    { value: "both", label: "Les deux : UE et hors UE" },
  ],
  over50kOpts: [{ value: "yes", label: "Oui" }, { value: "no", label: "Non" }, { value: "unsure", label: "Je ne suis pas sûr" }],
  irpfTitle: "Comment tu paies ton IRPF",
  seeDetails: "Voir les détails",
  hideDetails: "Masquer les détails",
  nextDeadline: "Prochaine échéance",
  amtEstimate: "Estimation",
  amtEstimateLabel: "Estimation indicative avec tes données dans SINFISCA",
  amtRefund: "à compenser ou rembourser",
  amtNoPayment: "Sans paiement",
  amtNoData: "Pas encore de données",
  amtDepends: "Dépend des retenues",
  amt130Review: "En général sans paiement (à vérifier)",
  amt130ReviewNote: "N'inclut pas le Modelo 130 : en général il ne te concerne pas.",
  amtQuarterTotal: "Total estimé du trimestre",
  amtRefundNote: (v: string) => `Le 303 est à compenser ou rembourser (${v}) ; il n'est pas déduit du total.`,
  amt100Advanced: "Déjà avancé cette année",
  amt100Paid130: "Modelo 130",
  amt100Withheld: "retenu par tes clients",
  amt100Note: "Le montant final dépend de ta déclaration de revenus (Renta).",
  activityOpts: [
    { value: "professional", label: "Je vends mon travail ou mes compétences", hint: "Un service que tu fais toi-même. Par exemple : design, programmation, marketing, conseil, traduction, photographie, cours…" },
    { value: "business", label: "Je vends des produits ou j'ai un commerce avec local", hint: "Par exemple : boutique (en ligne aussi), bar, restaurant, atelier, coiffure, transport…" },
    { value: "unsure", label: "Je ne sais pas", hint: "On te montrera quoi vérifier avec ton conseiller." },
  ],
  esClientTypeOpts: [
    { value: "businesses", label: "À des entreprises ou des autónomos", hint: "Par exemple : une agence, une boutique, un autre freelance avec son entreprise…" },
    { value: "individuals", label: "À des particuliers", hint: "Des personnes qui te paient pour elles-mêmes, pas pour une entreprise." },
    { value: "both", label: "Aux deux" },
    { value: "unsure", label: "Je ne sais pas" },
  ],
  esBusinessShareOpts: [
    { value: "most", label: "Presque tout (plus de 70 %)" },
    { value: "some", label: "Seulement une partie (moins de 70 %)" },
    { value: "unsure", label: "Je ne sais pas" },
  ],
  activityStartOpts: [
    { value: "recent", label: "Cette année ou l'une des deux années précédentes" },
    { value: "older", label: "Il y a plus de deux ans" },
    { value: "unsure", label: "Je ne sais pas" },
  ],
  resultsTitle: "Ton plan de modèles",
  quarterly: "Modèles trimestriels",
  annual: "Modèles annuels",
  obligatorio: "Obligatoire",
  revisar: "Facultatif ou à vérifier",
  deadline: "Délai",
  casillas: "Cases habituelles",
  casillasNote: "Cases habituelles selon le guide ; vérifie-les sur le site de l'AEAT.",
  official: "Page officielle AEAT",
  why: "Pourquoi ça te concerne",
  names: {
    "303": "Modèle 303 · TVA",
    "130": "Modèle 130 · Acompte IRPF",
    "349": "Modèle 349 · Opérations intracommunautaires",
    "111": "Modèle 111 · Retenues salaires et professionnels",
    "115": "Modèle 115 · Retenues sur loyers",
    "390": "Modèle 390 · Récapitulatif annuel de TVA",
    "100": "Modèle 100 · Déclaration de revenus",
    "721": "Modèle 721 · Crypto à l'étranger",
    "180": "Modèle 180 · Récapitulatif annuel des retenues sur loyers",
    "190": "Modèle 190 · Récapitulatif annuel des retenues",
  },
  deadlines: {
    "303": "T1 : 1–20 avril · T2 : 1–20 juillet · T3 : 1–20 octobre · T4 : 1–30 janvier (plus tôt en cas de prélèvement)",
    "130": "Mêmes délais que le 303 : 1–20 avril, juillet et octobre, et 1–30 janvier",
    "349": "En général trimestriel, mêmes délais que le 303 ; mensuel au-delà du seuil d'opérations intracommunautaires",
    "111": "Mêmes délais trimestriels que le 303",
    "115": "Mêmes délais trimestriels que le 303",
    "390": "Du 1er au 30 janvier de l'année suivante",
    "100": "Campagne de la Renta au printemps de l'année suivante (avril – juin)",
    "721": "Du 1er janvier au 31 mars de l'année suivante",
    "180": "Janvier de l'année suivante",
    "190": "Janvier de l'année suivante",
  },
  reasons: {
    "303_base": "En tant qu'autónomo, tu déposes le 303 chaque trimestre avec tes ventes et tes dépenses, même si tes ventes n'ont pas de TVA.",
    "303_noue_clients": "Tes services à des entreprises hors UE n'ont pas de TVA (non soumis, art. 69.Uno.1º), mais se déclarent en case 120.",
    "303_eu_clients": "Tes services à des entreprises d'un autre pays de l'UE vont en case 59 et en général aussi dans le modèle 349.",
    "303_es_clients": "Tes factures à des clients en Espagne portent la TVA espagnole, déclarée comme TVA collectée (cases 07 à 09 pour 21 %).",
    "303_eu_expenses": "Les dépenses chez des fournisseurs de l'UE sans TVA sont autoliquidées : collectée en 10 et 11, déductible en 36 et 37.",
    "303_noue_expenses": "Les dépenses chez des fournisseurs hors UE sans TVA sont autoliquidées : collectée en 12 et 13, déductible en 28 et 29.",
    "303_exempt": "",
    "130_required": "Tu paies ton IRPF chaque trimestre avec ce modèle : 20 % du bénéfice cumulé depuis le 1er janvier.",
    "130_required_none": "Tes clients ne te retirent pas d'IRPF sur la facture, donc tu le paies toi-même chaque trimestre avec ce modèle : 20 % du bénéfice cumulé depuis le 1er janvier.",
    "130_required_some": "Seule une partie de tes revenus a le retrait d'IRPF fait par ton client (moins de 70 %), donc tu paies aussi chaque trimestre avec ce modèle : 20 % du bénéfice cumulé depuis le 1er janvier.",
    "130_exempt": "Si 70 % ou plus de tes revenus de l'année précédente ont eu le retrait d'IRPF fait par ton client, tu n'as en général pas à déposer le 130. Vérifie si tu as commencé l'activité cette année.",
    "349_eu_clients": "Tu factures des services à des entreprises d'autres pays de l'UE : ce sont des opérations intracommunautaires à déclarer dans le 349.",
    "349_eu_expenses": "Tu achètes des services à des fournisseurs d'autres pays de l'UE : ils se déclarent aussi dans le 349.",
    "111_staff": "Tu retiens l'IRPF à des salariés ou professionnels : tu reverses ces retenues avec le 111.",
    "115_rent": "Tu retiens l'IRPF sur le loyer de ton bureau ou local : tu reverses cette retenue avec le 115.",
    "390_base": "Récapitulatif annuel de la TVA déclarée dans les 303 de l'année. Dans certains cas il n'est pas obligatoire ; vérifie sur le site de l'AEAT.",
    "100_activity": "Chaque année, tu déclares dans la Renta les revenus et dépenses de ton activité, crypto encaissée comprise, à sa valeur en euros.",
    "100_crypto": "Tes ventes, swaps, airdrops ou staking se déclarent dans la Renta : airdrops en gain dans la base générale ; ventes et swaps en gain ou perte dans la base de l'épargne (FIFO).",
    "721_yes": "Si au 31 décembre tu as plus de 50 000 € de crypto conservée à l'étranger, tu déposes cette déclaration informative.",
    "721_unsure": "Vérifie la valeur en euros de tes cryptos sur des exchanges ou dépositaires étrangers au 31 décembre. La crypto dans ton propre wallet n'est pas comptée selon la DGT.",
    "180_rent": "Récapitulatif annuel des retenues sur loyers déclarées dans les 115.",
    "190_staff": "Récapitulatif annuel des retenues déclarées dans les 111.",
  },
  notes: {
    "303_exempt": "Certaines activités exonérées de TVA (par exemple certaines activités médicales ou d'enseignement) ne déposent ni le 303 ni le 390.",
    "349_roi": "Pour travailler avec des entreprises de l'UE, il faut en général être inscrit au ROI (numéro de TVA intracommunautaire).",
    "fx_usd": "Paiements en dollars ou autre devise : convertis-les en euros au taux de la BCE du jour d'émission ou d'encaissement, et déclare le montant en euros.",
  },
  notesTitle: "À savoir",
  figuresTitle: "Tes chiffres dans SINFISCA",
  figuresQuarter: "Trimestre",
  figuresYear: "Année",
  figCobrado: "Encaissé (factures payées, en EUR)",
  figGastos: "Dépenses déductibles",
  figRcUe: "Dépenses en autoliquidation · fournisseurs UE",
  figRcNoUe: "Dépenses en autoliquidation · hors UE",
  fig130: "Estimation modèle 130 (cumul, 20 %)",
  fig130Ingresos: "Revenus cumulés (case 01)",
  fig130Gastos: "Dépenses cumulées (case 02)",
  fig130Cuota: "20 % du résultat (case 04)",
  figCryptoAirdrops: "Airdrops (base générale)",
  figCryptoSales: "Ventes et swaps (base de l'épargne)",
  figuresEmpty: "Pas encore de données enregistrées pour cette période.",
  figuresLinks: { gastos: "Voir Dépenses", cripto: "Voir Crypto", panel: "Voir le tableau" },
  chatTitle: "Pose ta question à l'assistant IA",
  chatIntro: "Pose tes questions sur tes modèles. L'assistant connaît tes réponses au quiz et tes chiffres.",
  chatPlaceholder: "Écris ta question…",
  chatSend: "Envoyer",
  chatThinking: "Réflexion…",
  chips: [
    "Où mettre une facture aux États-Unis dans le 303 ?",
    "Comment déclarer une dépense SaaS étrangère ?",
    "Dois-je déclarer si je n'ai pas converti mes USDC en euros ?",
    "Quels documents garder pour le trimestre ?",
  ],
  chipsNoCrypto: [
    "Où mettre une facture aux États-Unis dans le 303 ?",
    "Comment déclarer une dépense SaaS étrangère ?",
    "Comment déclarer une facture payée en dollars ?",
    "Quels documents garder pour le trimestre ?",
  ],
  chatUnavailable: "Le chat IA n'est pas encore activé (il faut activer Vercel AI Gateway sur le projet). Le quiz et ton plan de modèles fonctionnent quand même.",
  chatError: "Impossible d'obtenir une réponse. Réessaie dans un instant.",
  chatPaywall: "Ton essai est terminé. Abonne-toi pour utiliser l'assistant IA.",
  chatPaywallCta: "Voir l'abonnement",
  chatContextQuiz: "Réponses d'après ton quiz",
  chatContextNoQuiz: "Termine le quiz pour que l'assistant tienne compte de tes modèles.",
  chatClear: "Effacer la conversation",
  ayudaCalloutTitle: "Quels modèles dois-je déposer ?",
  ayudaCalloutBody: "Fais le quiz en 7 questions : il te dit quels modèles trimestriels et annuels te concernent, avec délais, cases et tes chiffres. Ensuite, pose tes questions à l'assistant IA.",
  ayudaCalloutCta: "Ouvrir l'assistant fiscal →",
  dashCallout: "Quels modèles dois-tu déposer ? Fais le quiz de l'assistant fiscal →",
  welcomeTitle: "Bienvenue sur SINFISCA !",
  welcomeBody: "Étape 1 : réponds à 7 questions (1 min) pour savoir exactement quels modèles Hacienda tu dois remplir.",
  welcomeSkip: "Passer et aller au tableau",
  welcomeSkipShort: "Passer",
  suggestedBadge: "Suggéré",
  chatDirect: "Tu préfères poser ta question directement à l'IA ?",
  disclaimerShort: "Outil d'orientation générale, pas un conseil fiscal officiel. Vérifie toujours sur le site de l'AEAT.",
  welcomeDoneTitle: "C'est fait ! Tu sais quels modèles te concernent.",
  welcomeDoneBody: "Étape suivante : configure tes données si ce n'est pas déjà fait et crée ta première facture.",
  welcomeGoPanel: "Aller à mon tableau et créer ma première facture",
};

export function asistenteCopy(locale: Locale): AsistenteCopy {
  return locale === "fr" ? fr : es;
}
