/** Flag local « quiz d'accueil vu / passé » par utilisateur. */
export const QUIZ_WELCOME_URL = "/asistente?welcome=1";

export function quizOnboardingKey(userId: string): string {
  return `facturas_quiz_onboarding_done_${userId}`;
}

export function isQuizOnboardingDone(userId: string | null | undefined): boolean {
  if (!userId || typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(quizOnboardingKey(userId)) === "1";
  } catch {
    return true;
  }
}

export function markQuizOnboardingDone(userId: string | null | undefined): void {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(quizOnboardingKey(userId), "1");
  } catch {
    /* ignore */
  }
}
