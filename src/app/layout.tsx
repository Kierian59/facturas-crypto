import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { Providers } from "@/components/Providers";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-dm-sans",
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
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={dmSans.variable}>
      <body className="antialiased">
        <ClerkProvider signUpForceRedirectUrl="/asistente?welcome=1">
          <Providers>{children}</Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
