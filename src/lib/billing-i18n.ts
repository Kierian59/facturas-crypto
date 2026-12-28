import type { Locale } from "./i18n";

const es = {
  nav: "Suscripción",
  kicker: "Cuenta",
  title: "Suscripción",
  trialBanner: (d: number) => (d === 1 ? "Queda 1 día de tu prueba gratis" : `Quedan ${d} días de tu prueba gratis`),
  subscribeShort: "Suscribirme · 14,99 €/mes",
  ownerBadge: "Cuenta propietaria · acceso gratuito de por vida",
  ownerBody: "Tu cuenta tiene acceso completo sin suscripción.",
  trialTitle: "Prueba gratis en curso",
  trialBody: (d: number, date: string) =>
    (d === 1 ? "Te queda 1 día" : `Te quedan ${d} días`) + ` de prueba gratis (hasta el ${date}). Después, 14,99 €/mes. Sin permanencia.`,
  activeTitle: "Suscripción activa",
  activeBody: (date: string) => (date ? `Tu suscripción está activa. Próxima renovación: ${date}.` : "Tu suscripción está activa."),
  cancelScheduled: (date: string) => `Cancelación programada: tu acceso termina el ${date}.`,
  pastDue: "El último pago no se ha podido cobrar. Actualiza tu método de pago desde «Gestionar suscripción».",
  expiredTitle: "Tu prueba gratis ha terminado",
  expiredBody:
    "Para seguir creando y modificando facturas, gastos y operaciones, suscríbete por 14,99 €/mes. Tus datos siguen guardados y puedes consultarlos y descargar tus copias.",
  price: "14,99 € / mes",
  subscribe: "Suscribirme — 14,99 € / mes",
  manage: "Gestionar suscripción",
  redirecting: "Abriendo Stripe…",
  notConfigured: "El pago con tarjeta aún no está activado. Vuelve a intentarlo más adelante.",
  error: "No se ha podido abrir Stripe. Inténtalo de nuevo.",
  secure: "Pago seguro con Stripe. Cancela cuando quieras.",
  readOnly: "Modo solo lectura",
  checkoutSuccess: "¡Gracias! Tu suscripción se está activando. Si no aparece todavía, espera unos segundos y recarga.",
  checkoutCancel: "Pago cancelado. No se ha cobrado nada.",
  backToApp: "Volver al panel",
  trialEnds: "Fin de la prueba",
  renews: "Renovación",
};

type BillingCopy = typeof es;

const fr: BillingCopy = {
  nav: "Abonnement",
  kicker: "Compte",
  title: "Abonnement",
  trialBanner: (d: number) => (d === 1 ? "Il reste 1 jour d'essai gratuit" : `Il reste ${d} jours d'essai gratuit`),
  subscribeShort: "S'abonner · 14,99 €/mois",
  ownerBadge: "Compte propriétaire · accès gratuit à vie",
  ownerBody: "Ton compte a un accès complet sans abonnement.",
  trialTitle: "Essai gratuit en cours",
  trialBody: (d: number, date: string) =>
    (d === 1 ? "Il te reste 1 jour" : `Il te reste ${d} jours`) + ` d'essai gratuit (jusqu'au ${date}). Ensuite, 14,99 €/mois. Sans engagement.`,
  activeTitle: "Abonnement actif",
  activeBody: (date: string) => (date ? `Ton abonnement est actif. Prochain renouvellement : ${date}.` : "Ton abonnement est actif."),
  cancelScheduled: (date: string) => `Résiliation programmée : ton accès se termine le ${date}.`,
  pastDue: "Le dernier paiement n'a pas pu être encaissé. Mets à jour ton moyen de paiement via « Gérer l'abonnement ».",
  expiredTitle: "Ton essai gratuit est terminé",
  expiredBody:
    "Pour continuer à créer et modifier tes factures, dépenses et opérations, abonne-toi pour 14,99 €/mois. Tes données restent enregistrées : tu peux les consulter et télécharger tes sauvegardes.",
  price: "14,99 € / mois",
  subscribe: "S'abonner — 14,99 € / mois",
  manage: "Gérer l'abonnement",
  redirecting: "Ouverture de Stripe…",
  notConfigured: "Le paiement par carte n'est pas encore activé. Réessaie plus tard.",
  error: "Impossible d'ouvrir Stripe. Réessaie.",
  secure: "Paiement sécurisé par Stripe. Résiliable à tout moment.",
  readOnly: "Mode lecture seule",
  checkoutSuccess: "Merci ! Ton abonnement est en cours d'activation. S'il n'apparaît pas encore, attends quelques secondes et recharge.",
  checkoutCancel: "Paiement annulé. Rien n'a été débité.",
  backToApp: "Retour au tableau de bord",
  trialEnds: "Fin de l'essai",
  renews: "Renouvellement",
};

export function billingCopy(locale: Locale | string | undefined): BillingCopy {
  return locale === "fr" ? fr : es;
}
