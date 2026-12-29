"use client";

import { useStore } from "@/lib/store";

/** Aviso visible cuando la última sauvegarde en el servidor ha fallado (antes solo se escribía en la consola). */
export function SaveErrorBanner() {
  const { saveError, retrySave, settings } = useStore();
  if (saveError == null) return null;
  const fr = settings.locale === "fr";
  const msg =
    saveError === 402
      ? fr
        ? "Modifications non enregistrées : l'abonnement est nécessaire pour enregistrer."
        : "Cambios no guardados: hace falta una suscripción para guardar."
      : saveError === 401
        ? fr
          ? "Modifications non enregistrées : la session a expiré. Reconnecte-toi."
          : "Cambios no guardados: la sesión ha caducado. Vuelve a iniciar sesión."
        : fr
          ? "Les dernières modifications n'ont pas pu être enregistrées sur le serveur. Ne recharge pas la page avant d'avoir réessayé."
          : "No se han podido guardar los últimos cambios en el servidor. No recargues la página antes de reintentar.";
  return (
    <div role="alert" className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger/10 px-4 py-2 text-sm text-danger">
      <span>{msg}</span>
      <button type="button" onClick={retrySave} className="rounded-lg border border-danger/40 px-2 py-1 text-xs font-medium hover:bg-danger/10">
        {fr ? "Réessayer" : "Reintentar"}
      </button>
    </div>
  );
}
