"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { StoreProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

function isAuthPath(pathname: string | null) {
  if (!pathname) return false;
  return pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up");
}

export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();
  if (isAuthPath(pathname)) {
    return <>{children}</>;
  }
  // Landing pública en "/" para visitantes: sin menú de la app ni carga de datos.
  if (pathname === "/" && (!isLoaded || !isSignedIn)) {
    return <>{children}</>;
  }

  return (
    <StoreProvider>
      <AppShell>{children}</AppShell>
    </StoreProvider>
  );
}
