/**
 * The admin session: a signed cookie that says which GitHub account signed in and until when.
 * HttpOnly, Secure, SameSite=Strict, 8 hours. Every write also checks the Origin header.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { APIContext, AstroCookieSetOptions } from "astro";
import { config, missingSettings, publicOrigin } from "./config";

export interface Session {
  id: number;
  login: string;
  exp: number;
}

const MAX_AGE = 8 * 60 * 60;
export const COOKIE = import.meta.env.DEV ? "admin_session" : "__Host-admin_session";
export const STATE_COOKIE = import.meta.env.DEV ? "admin_state" : "__Host-admin_state";

export const cookieOptions = (maxAge: number): AstroCookieSetOptions => ({
  path: "/",
  httpOnly: true,
  secure: !import.meta.env.DEV,
  sameSite: "lax",
  maxAge,
});

const sign = (payload: string) => createHmac("sha256", config.sessionSecret!).update(payload).digest("base64url");

export function openSession(context: APIContext, user: { id: number; login: string }) {
  const session: Session = { id: user.id, login: user.login, exp: Math.floor(Date.now() / 1000) + MAX_AGE };
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  context.cookies.set(COOKIE, `${payload}.${sign(payload)}`, { ...cookieOptions(MAX_AGE), sameSite: "strict" });
}

export function readSession(context: APIContext): Session | null {
  if (config.local) return { id: config.adminId, login: "local", exp: Infinity };
  if (!config.sessionSecret) return null;
  const value = context.cookies.get(COOKIE)?.value;
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (session.id !== config.adminId || session.exp < Date.now() / 1000) return null;
    return session;
  } catch {
    return null;
  }
}

export const randomState = () => randomBytes(24).toString("base64url");

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/**
 * The session, or the Response to send back: 503 when the backoffice is not configured,
 * 401 without a valid session, 403 for a write from another origin.
 */
export function guard(context: APIContext, { write = false } = {}): Session | Response {
  const missing = missingSettings();
  if (missing.length) return json({ error: `Backoffice non configuré : ${missing.join(", ")}.` }, 503);
  const session = readSession(context);
  if (!session) return json({ error: "Session expirée, reconnecte-toi." }, 401);
  if (write) {
    const origin = context.request.headers.get("origin");
    if (origin !== publicOrigin(context.url)) return json({ error: "Origine refusée." }, 403);
    if (!context.request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "JSON attendu." }, 415);
  }
  return session;
}
