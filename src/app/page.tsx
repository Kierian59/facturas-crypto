import { auth } from "@clerk/nextjs/server";
import { Dashboard } from "@/components/Dashboard";
import { Landing } from "@/components/Landing";

export const dynamic = "force-dynamic";

/** "/" : landing pública para visitantes, Panel para usuarios conectados. */
export default async function HomePage() {
  const { userId } = await auth();
  if (!userId) return <Landing />;
  return <Dashboard />;
}
