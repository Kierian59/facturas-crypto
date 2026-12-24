import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { Providers } from "@/components/Providers";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Facturas Crypto · Facturación y asistente fiscal para autónomos en España",
  description:
    "Facturas en EUR, gastos deducibles y quiz IA que te dice qué modelos de Hacienda presentar (303, 130, 349, 100…). Para autónomos en España, cobres por transferencia, Stripe, PayPal, Wise o cripto.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3eee4",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${outfit.variable} ${fraunces.variable}`}>
      <body className="antialiased">
        <ClerkProvider signUpForceRedirectUrl="/asistente?welcome=1">
          <Providers>{children}</Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
