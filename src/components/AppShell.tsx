"use client";

import Link from "next/link";
import { SaveErrorBanner } from "./SaveErrorBanner";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore, useT } from "@/lib/store";
import { UserButton, useAuth, useClerk } from "@clerk/nextjs";
import { isQuizOnboardingDone, QUIZ_WELCOME_URL } from "@/lib/quiz-onboarding";
import { LanguageToggle } from "@/components/ui";
import { activityForLocale, type Locale } from "@/lib/i18n";
import { billingCopy } from "@/lib/billing-i18n";
import { PaywallCard } from "@/components/BillingActions";
import { SinfiscaMark } from "@/components/SinfiscaMark";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, settings, updateSettings, subscription, invoices } = useStore();
  const { userId, isSignedIn } = useAuth();
  const b = billingCopy(settings.locale);
  const expired = subscription?.access === "expired";
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const isPrint = pathname.includes("/imprimer");
  const isWelcome = pathname.startsWith("/bienvenue");
  const isBilling = pathname.startsWith("/billing");
  const isAsistente = pathname.startsWith("/asistente");
  const [menuOpen, setMenuOpen] = useState(false);

  // El menú lateral móvil se cierra al cambiar de página.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!ready) return;
    // El perfil emisor (/bienvenue) solo se exige al crear una factura; el panel y el asistente quedan libres.
    if (!settings.onboarded && pathname.startsWith("/facturas/nouvelle")) router.replace("/bienvenue");
    if (settings.onboarded && isWelcome) {
      // Cuenta nueva sin facturas que aún no ha visto el quiz: primer paso = asistente fiscal.
      const fresh = invoices.length === 0 && !isQuizOnboardingDone(userId);
      router.replace(fresh ? QUIZ_WELCOME_URL : "/panel");
    }
  }, [ready, settings.onboarded, isWelcome, pathname, router, invoices.length, userId]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = settings.locale === "fr" ? "fr" : "es";
  }, [ready, settings.locale]);

  function setLocale(locale: Locale) {
    updateSettings({
      locale,
      activity: activityForLocale(settings.activity, locale),
    });
  }

  const calendarLabel = settings.locale === "fr" ? "Calendrier fiscal" : "Calendario fiscal";
  const BASE_NAV = [
    { href: "/panel", label: t.nav.dashboard, icon: IconHome },
    { href: "/facturas", label: t.nav.facturas, icon: IconSheet },
    { href: "/clients", label: t.nav.clients, icon: IconPeople },
    { href: "/gastos", label: t.nav.expenses, icon: IconReceipt },
    { href: "/parametres", label: t.nav.settings, icon: IconGear },
  ];
  const CALENDAR_NAV = { href: "/calendario", label: calendarLabel, icon: IconCalendar };
  const HELP_NAV = { href: "/ayuda", label: t.nav.help, icon: IconHelp };

  // La barra móvil muestra una etiqueta corta para que quepan las 7 entradas.
  const NAV = [
    ...BASE_NAV,
    { ...CALENDAR_NAV, label: settings.locale === "fr" ? "Calendrier" : "Calendario" },
    HELP_NAV,
  ];

  // Barra lateral (escritorio): incluye el Asistente fiscal y el calendario fiscal.
  const SIDE_NAV = [
    ...BASE_NAV,
    { href: "/asistente", label: settings.locale === "fr" ? "Assistant fiscal" : "Asistente fiscal", icon: IconSpark },
    CALENDAR_NAV,
    HELP_NAV,
  ];

  const banner =
    subscription?.access === "trialing" && !isBilling ? (
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D8E0DC] bg-[#E9F9DC] px-4 py-2 text-sm text-ink-soft">
        <span>{b.trialBanner(subscription.daysLeft)}</span>
        <Link href="/billing" className="font-medium text-terracotta underline underline-offset-2">
          {b.subscribeShort}
        </Link>
      </div>
    ) : null;

  const logoLabel = settings.locale === "fr" ? "SINFISCA, aller au tableau de bord" : "SINFISCA, ir al panel";

  const sidebarInner = (
    <>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <Link href="/panel" aria-label={logoLabel} onClick={() => setMenuOpen(false)} className="flex shrink-0 cursor-pointer items-center gap-3 mb-8">
          <SinfiscaMark size={38} />
          <span>
            <span className="block font-display text-[1.15rem] leading-tight">SINFISCA</span>
            <span className="block text-[11px] uppercase tracking-[0.16em] text-muted">
              {t.cryptoEur}
            </span>
          </span>
        </Link>
        <nav className="flex flex-col gap-1">
          {SIDE_NAV.map((item) => {
            const active = item.href === "/panel" ? pathname === "/panel" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-olive text-[#f6f3ec]"
                    : "text-ink-soft hover:bg-card"
                }`}
              >
                <item.icon />
                {item.label}
              </Link>
            );
          })}
        </nav>
        </div>
        <div className="shrink-0 space-y-3 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wide text-muted">{t.lang}</span>
            <LanguageToggle locale={settings.locale} onChange={setLocale} />
          </div>
          <Link
            href="/billing"
            className={"flex items-center justify-between gap-2 rounded-lg px-1 py-0.5 text-[11px] uppercase tracking-wide hover:text-terracotta " + (isBilling ? "text-terracotta" : "text-muted")}
          >
            <span>{b.nav}</span>
            {subscription?.access === "trialing" ? <span className="tabular normal-case">{subscription.daysLeft} d</span> : null}
          </Link>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wide text-muted">{settings.locale === "fr" ? "Compte" : "Cuenta"}</span>
            <UserButton />
          </div>
          <SignOutControl locale={settings.locale} fullWidth />
          <p className="text-[11px] leading-relaxed text-muted">
            {t.localTool}
          </p>
        </div>
    </>
  );

  const menuLabel = settings.locale === "fr" ? "Menu" : "Menú";
  const closeLabel = settings.locale === "fr" ? "Fermer le menu" : "Cerrar menú";
  const menuButton = (extra: string) => (
    <button
      type="button"
      onClick={() => setMenuOpen(true)}
      aria-label={menuLabel}
      title={menuLabel}
      className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-ink-soft hover:bg-card " + extra}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>
  );
  // Menú lateral deslizante (móvil, y en todas las pantallas antes de crear el perfil emisor).
  const drawer = menuOpen ? (
    <div className="no-print fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={menuLabel}>
      <button type="button" aria-label={closeLabel} className="absolute inset-0 bg-black/30" onClick={() => setMenuOpen(false)} />
      <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-hidden border-r border-line bg-paper px-5 py-6 shadow-xl">
        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          aria-label={closeLabel}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-card"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        {sidebarInner}
      </aside>
    </div>
  ) : null;

  // Landing pública en "/" para visitantes: sin menú de la app.
  if (pathname === "/") {
    return <>{children}</>;
  }

  if (!ready) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <div className="text-center">
          <Link
            href={isSignedIn === false ? "/" : "/panel"}
            aria-label={isSignedIn === false ? (settings.locale === "fr" ? "SINFISCA, aller à l'accueil" : "SINFISCA, ir al inicio") : logoLabel}
            className="block cursor-pointer"
          >
            <SinfiscaMark size={44} className="mx-auto" />
            <span className="mt-3 block font-display text-lg">SINFISCA</span>
          </Link>
          <p className="text-sm text-muted">{t.loading}</p>
        </div>
      </div>
    );
  }

  if (isPrint) return <>{children}</>;

  if (!settings.onboarded) {
    // Sin menú todavía, pero con el mismo margen horizontal que el resto de la app
    // (p. ej. /asistente?welcome=1 justo después del registro).
    // Barra mínima con «Cerrar sesión»: sin ella, una cuenta conectada sin perfil emisor
    // no tenía ningún botón de desconexión visible.
    return (
      <>
        <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur md:px-8">
          {menuButton("")}
          <Link href="/panel" aria-label={logoLabel} className="flex cursor-pointer items-center gap-3">
            <SinfiscaMark size={34} />
            <span className="font-display text-lg">SINFISCA</span>
          </Link>
          <span className="ml-auto flex items-center gap-2">
            {!isBilling ? (
              <Link href="/billing" className="hidden text-xs uppercase tracking-wide text-muted hover:text-terracotta sm:inline">
                {b.nav}
              </Link>
            ) : null}
            <LanguageToggle locale={settings.locale} onChange={setLocale} />
            <SignOutControl locale={settings.locale} />
          </span>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-5 md:px-8 md:py-8"><SaveErrorBanner />{banner}{children}</main>
        {drawer}
      </>
    );
  }


  const content = expired && !isBilling ? (
    <div className="py-6">
      <PaywallCard />
      <p className="mt-4 text-center text-sm">
        <Link href="/billing" className="text-olive underline">
          {b.nav}
        </Link>
      </p>
    </div>
  ) : (
    children
  );

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15.5rem_1fr]">
      {/* Escritorio: barra lateral fija a la altura de la ventana; el menú se desplaza y el pie
          (con «Cerrar sesión») queda siempre visible, aunque la página sea larga o la pantalla baja. */}
      <aside className="no-print hidden md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:self-start overflow-hidden border-r border-line bg-paper-2/50 px-5 py-6">
        {sidebarInner}
      </aside>

      <div className="pb-24 md:pb-0">
        <header className="no-print md:hidden sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-paper/90 px-3 py-3 backdrop-blur sm:gap-3 sm:px-4">
          {menuButton("")}
          <Link href="/panel" aria-label={logoLabel} className="flex cursor-pointer items-center gap-2 sm:gap-3">
            <SinfiscaMark size={34} />
            <span className="font-display text-lg max-[419px]:hidden">SINFISCA</span>
          </Link>
          <span className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageToggle locale={settings.locale} onChange={setLocale} />
            <UserButton />
            <SignOutControl locale={settings.locale} />
          </span>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-5 md:px-8 md:py-8">{banner}<SaveErrorBanner />{content}</main>
      </div>

      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-20 border-t border-line bg-card/95 backdrop-blur">
        <ul className="grid grid-cols-7">
          {NAV.map((item) => {
            const active = item.href === "/panel" ? pathname === "/panel" : pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-label={item.href === "/calendario" ? calendarLabel : undefined}
                  title={item.href === "/calendario" ? calendarLabel : undefined}
                  className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${
                    active ? "text-terracotta" : "text-muted"
                  }`}
                >
                  <item.icon />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {drawer}
    </div>
  );
}

function signOutLabel(locale: Locale) {
  return locale === "fr" ? "Déconnexion" : "Cerrar sesión";
}

/**
 * Botón de desconexión visible (escritorio: pie de la barra lateral; móvil: cabecera superior).
 * Llama a Clerk signOut y vuelve a la landing «/».
 */
function SignOutControl({ locale, fullWidth = false }: { locale: Locale; fullWidth?: boolean }) {
  const { signOut } = useClerk();
  const label = signOutLabel(locale);
  return (
    <button
      type="button"
      onClick={() => {
        void signOut({ redirectUrl: "/" });
      }}
      aria-label={label}
      title={label}
      className={
        "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-2 border-forest bg-white font-bold text-forest transition-colors hover:bg-lime " +
        (fullWidth ? "w-full px-4 py-2 text-sm" : "px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm")
      }
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
      <span>{label}</span>
    </button>
  );
}

function IconHome() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />
    </svg>
  );
}
function IconSheet() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M7 3h8l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M15 3v5h5M8 13h8M8 17h6" />
    </svg>
  );
}
function IconPeople() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19c.6-3 2.8-5 5.5-5s4.9 2 5.5 5" />
      <circle cx="17" cy="9" r="2.2" />
      <path d="M16 14.2c2.2.4 3.8 2 4.4 4.3" />
    </svg>
  );
}
function IconGear() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3V20.5M4.8 6.5l1.6 1.6M17.6 15.9l1.6 1.6M3.5 12h2.2M18.3 12H20.5M4.8 17.5l1.6-1.6M17.6 8.1l1.6-1.6" />
    </svg>
  );
}
function IconHelp() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.7-2.4 2-2.4 3.6" />
      <path d="M12 17h.01" />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}
function IconSpark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z" />
    </svg>
  );
}
function IconReceipt() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
  );
}
