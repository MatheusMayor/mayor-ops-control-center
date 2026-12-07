/** Regras do ADR 0003. Funções puras: a persistência fica em login-repository.ts. */
export const MAX_FAILURES = 6;
export const ALERT_AT_FAILURES = 3;
export const BLOCK_MINUTES = 30;
export const IP_WINDOW_MINUTES = 15;

export type FailureContext = {
  /** Falhas seguidas do e-mail, já contando a tentativa atual. */
  emailConsecutiveFailures: number;
  /** Falhas do IP na janela de 15 min, já contando a tentativa atual. */
  ipFailuresInWindow: number;
};

export type FailureDecision = {
  blockEmail: boolean;
  blockIp: boolean;
  alert: "BLOQUEIO" | "FALHAS" | null;
};

export function evaluateFailure(ctx: FailureContext): FailureDecision {
  const blockEmail = ctx.emailConsecutiveFailures >= MAX_FAILURES;
  const blockIp = ctx.ipFailuresInWindow >= MAX_FAILURES;
  let alert: FailureDecision["alert"] = null;
  if (blockEmail || blockIp) alert = "BLOQUEIO";
  else if (ctx.emailConsecutiveFailures === ALERT_AT_FAILURES) alert = "FALHAS";
  return { blockEmail, blockIp, alert };
}

/** Conta falhas seguidas a partir da tentativa mais recente até o último sucesso. */
export function consecutiveFailures(attemptsNewestFirst: { success: boolean }[]): number {
  let n = 0;
  for (const a of attemptsNewestFirst) {
    if (a.success) break;
    n++;
  }
  return n;
}

export function remainingAttempts(emailConsecutiveFailures: number): number {
  return Math.max(0, MAX_FAILURES - emailConsecutiveFailures);
}

export function blockedUntil(now: Date): Date {
  return new Date(now.getTime() + BLOCK_MINUTES * 60_000);
}

/** "admin@empresa.com" -> "ad***@empresa.com". Usado em alertas para não expor o e-mail inteiro. */
export function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.trim().toLowerCase().split("@");
  if (!domain) return "***";
  return `${user.slice(0, 2)}***@${domain}`;
}
