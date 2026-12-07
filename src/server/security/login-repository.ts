import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { IP_WINDOW_MINUTES, blockedUntil, consecutiveFailures, evaluateFailure, maskEmail } from "./login-guard";

export type ActiveBlock = { kind: "EMAIL" | "IP"; blocked_until: string };

export async function findActiveBlock(emailHash: string, ip: string | null): Promise<ActiveBlock | null> {
  const admin = createAdminClient();
  const keys = ip ? [emailHash, ip] : [emailHash];
  const { data, error } = await admin
    .from("login_blocks")
    .select("kind, blocked_until")
    .in("key", keys)
    .is("unblocked_at", null)
    .gt("blocked_until", new Date().toISOString())
    .order("blocked_until", { ascending: false })
    .limit(1);
  if (error) throw new Error("login_blocks lookup failed");
  return (data?.[0] as ActiveBlock | undefined) ?? null;
}

export async function recordSuccess(emailHash: string, ip: string | null) {
  const admin = createAdminClient();
  await admin.from("login_attempts").insert({ email_hash: emailHash, ip, success: true });
}

/** Registra a falha e aplica as regras do ADR 0003. Devolve quantas tentativas restam ao e-mail. */
export async function recordFailure(email: string, emailHash: string, ip: string | null) {
  const admin = createAdminClient();
  await admin.from("login_attempts").insert({ email_hash: emailHash, ip, success: false });

  const since24h = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { data: emailAttempts } = await admin
    .from("login_attempts")
    .select("success")
    .eq("email_hash", emailHash)
    .gte("created_at", since24h)
    .order("created_at", { ascending: false })
    .limit(20);
  const emailFails = consecutiveFailures(emailAttempts ?? []);

  let ipFails = 0;
  if (ip) {
    const sinceWindow = new Date(Date.now() - IP_WINDOW_MINUTES * 60_000).toISOString();
    const { count } = await admin
      .from("login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("ip", ip)
      .eq("success", false)
      .gte("created_at", sinceWindow);
    ipFails = count ?? 0;
  }

  const decision = evaluateFailure({ emailConsecutiveFailures: emailFails, ipFailuresInWindow: ipFails });
  const until = blockedUntil(new Date()).toISOString();
  const masked = maskEmail(email);
  const blocks = [
    ...(decision.blockEmail ? [{ kind: "EMAIL", key: emailHash, label: masked, blocked_until: until }] : []),
    ...(decision.blockIp && ip ? [{ kind: "IP", key: ip, label: ip, blocked_until: until }] : []),
  ];
  if (blocks.length) await admin.from("login_blocks").insert(blocks);
  if (decision.alert) {
    await admin.from("security_alerts").insert({
      kind: decision.alert,
      email_masked: masked,
      ip,
      attempts: Math.max(emailFails, ipFails),
    });
  }
  return { emailFails, blocked: blocks.length > 0 };
}
