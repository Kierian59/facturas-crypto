import { SignIn } from "@clerk/nextjs";
import Link from "next/link";

export default function SignInPage() {
  return (
    <div className="min-h-dvh grid place-items-center px-4 py-10 bg-paper">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" aria-label="SINFISCA, ir al inicio" className="mx-auto flex w-fit cursor-pointer flex-col items-center gap-2">
            <span className="stamp mx-auto text-lg inline-grid place-items-center">S</span>
            <h1 className="font-display text-2xl">SINFISCA</h1>
          </Link>
          <p className="text-sm text-muted">
            Continuer avec Google · Continuar con Google
          </p>
        </div>
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          forceRedirectUrl="/panel"
          signUpForceRedirectUrl="/asistente?welcome=1"
          appearance={{
            variables: {
              colorPrimary: "#163300",
              borderRadius: "0.75rem",
              fontFamily: "var(--font-dm-sans), DM Sans, sans-serif",
            },
            elements: {
              rootBox: "mx-auto w-full",
              card: "shadow-none border border-line bg-card rounded-2xl",
            },
          }}
        />
      </div>
    </div>
  );
}
