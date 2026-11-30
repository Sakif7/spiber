import { parseJson } from "@/lib/http/validate";
import { ok, fail } from "@/lib/http/respond";
import { loginInputSchema } from "@/lib/schemas/user";
import { login } from "@/lib/services/auth.service";
import { setAuthCookies } from "@/lib/auth/session";
import { rateLimit, clientIp } from "@/lib/auth/rate-limit";
import { mergeGuestSessionInto } from "@/lib/shop/merge-guest-session";
import { writeAudit } from "@/lib/repositories/audit.repo";
import { logger } from "@/lib/log";

export async function POST(req: Request) {
  if (!rateLimit(`login:${clientIp(req)}`, 10, 60_000).ok) {
    return fail({ code: "rate_limited" }, 429);
  }
  const parsed = await parseJson(req, loginInputSchema);
  if (!parsed.success) {
    return fail({ code: "invalid_input", details: parsed.issues }, 400);
  }
  const result = await login(parsed.data);
  if (!result.ok) {
    return fail(
      { code: result.code },
      result.code === "email_not_verified" ? 403 : 401,
    );
  }
  await setAuthCookies(result.tokens.accessToken, result.tokens.refreshToken);
  // Capture verified identity only; credentials and session tokens must never
  // be copied into an audit snapshot. A logging outage must not block sign-in.
  await writeAudit(
    {
      actorId: result.user.id,
      action: "auth.login",
      entityType: "User",
      entityId: result.user.id,
      after: {
        name: result.user.name,
        email: result.user.email,
        roles: result.user.roles,
        method: "password",
        userAgent: req.headers.get("user-agent")?.slice(0, 512) ?? null,
      },
    },
    req,
  ).catch(() => {
    // Avoid logging database errors that may contain inserted document data.
    logger.warn("Login audit write failed", { actorId: result.user.id });
  });
  // Adopt whatever this person collected while browsing as a guest (carts +
  // quote list). Best-effort — never blocks the sign-in.
  await mergeGuestSessionInto(result.user.id);
  return ok({ user: result.user });
}
