import { Dashboard } from "@/components/Dashboard";

export const dynamic = "force-dynamic";

/** "/panel" : panel del trimestre (requiere sesión, protegido por Clerk). */
export default function PanelPage() {
  return <Dashboard />;
}
