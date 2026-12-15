import { siteConfig } from "@/content/site";
import { buildContactEmail, ContactPayloadSchema } from "@/lib/contact";

export const dynamic = "force-dynamic";

const ACTION = "contact";

function json(body: Record<string, unknown>, status: number): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * `cloudflare:workers` only resolves inside the Worker bundle (Vite). The
 * ignore comments keep `next build` from trying to bundle it.
 */
async function getEnv() {
  const mod = await import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ "cloudflare:workers"
  );
  return mod.env;
}

async function verifyTurnstile(
  token: string,
  secret: string,
  ip: string | null,
  expectedHostname: string,
): Promise<boolean> {
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return false;
    const result = (await res.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };
    return (
      result.success === true && result.action === ACTION && result.hostname === expectedHostname
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request): Promise<Response> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, error: "invalid" }, 400);
  }

  const parsed = ContactPayloadSchema.safeParse(raw);
  if (!parsed.success) return json({ ok: false, error: "invalid" }, 400);
  const payload = parsed.data;

  // Honeypot tripped: pretend success so bots learn nothing.
  if (payload.website) return json({ ok: true }, 200);

  const env = await getEnv();
  const verified = await verifyTurnstile(
    payload.turnstileToken,
    env.TURNSTILE_SECRET_KEY,
    request.headers.get("CF-Connecting-IP"),
    new URL(request.url).hostname,
  );
  if (!verified) return json({ ok: false, error: "verification" }, 403);

  const route = siteConfig.contact[payload.topic];
  try {
    await env.EMAIL.send(buildContactEmail(payload, route));
  } catch (err) {
    const code = err instanceof Error && "code" in err ? String(err.code) : "unknown";
    console.error("[contact] send failed", code, err instanceof Error ? err.message : "");
    // TEMPORARY debugging aid: expose only well-formed Email Sending codes
    // (e.g. E_SENDER_NOT_VERIFIED), never message text. Remove once sending is verified.
    const safeCode = /^E_[A-Z_]{3,40}$/.test(code) ? code : undefined;
    return json({ ok: false, error: "send", code: safeCode }, 502);
  }
  return json({ ok: true }, 200);
}
