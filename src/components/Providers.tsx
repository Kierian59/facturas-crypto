"use client";

import { usePathname } from "next/navigation";
import { StoreProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

function isAuthPath(pathname: string | null) {
  if (!pathname) return false;
  return pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up");
}

export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isAuthPath(pathname)) {
    return <>{children}</>;
  }
  // Siempre dentro de StoreProvider (salvo sign-in/sign-up): el Panel (<Dashboard />) usa useStore().
  // Antes se omitía el provider en "/" cuando useAuth() aún no estaba cargado (!isLoaded), lo que en el
  // servidor es siempre el caso (ClerkProvider sin `dynamic`), y el Panel de un usuario conectado
  // lanzaba "useStore hors StoreProvider" → "This page couldn't load".
  // La landing pública en "/" para visitantes se muestra sin menú: lo decide AppShell.
  return (
    <StoreProvider>
      <AppShell>{children}</AppShell>
    </StoreProvider>
  );
}
