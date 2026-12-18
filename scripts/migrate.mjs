// Applique les migrations Prisma pendant le build (Vercel).
// Utilise la connexion directe Neon si elle existe (les migrations passent mal par le pooler).
// Réessaie jusqu'à 3 fois (pause de 5 s) en cas d'échec transitoire : réveil de Neon,
// ou plusieurs projets Vercel qui migrent la même base en même temps.
import { execSync } from "node:child_process";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] Pas de DATABASE_URL : migrations ignorées.");
  process.exit(0);
}

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = 5000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
  try {
    execSync("npx prisma migrate deploy", {
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: url },
    });
    if (attempt > 1) console.log(`[migrate] OK à la tentative ${attempt}.`);
    process.exit(0);
  } catch (err) {
    console.error(`[migrate] Tentative ${attempt}/${MAX_ATTEMPTS} échouée.`);
    if (attempt === MAX_ATTEMPTS) {
      console.error("[migrate] Abandon après " + MAX_ATTEMPTS + " tentatives.");
      process.exit(typeof err?.status === "number" && err.status !== 0 ? err.status : 1);
    }
    console.log(`[migrate] Nouvelle tentative dans ${BACKOFF_MS / 1000} s…`);
    await sleep(BACKOFF_MS);
  }
}
