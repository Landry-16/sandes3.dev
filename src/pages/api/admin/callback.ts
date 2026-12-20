import type { APIRoute } from "astro";
import { config } from "../../../lib/admin/config";
import { openSession, STATE_COOKIE } from "../../../lib/admin/session";

export const prerender = false;

/** GitHub sends the visitor back here. Only the account whose id is ADMIN_GITHUB_ID gets a session. */
export const GET: APIRoute = async (context) => {
  const back = (error?: string) => context.redirect(error ? `/admin/?erreur=${encodeURIComponent(error)}` : "/admin/");
  const code = context.url.searchParams.get("code");
  const state = context.url.searchParams.get("state");
  const expected = context.cookies.get(STATE_COOKIE)?.value;
  context.cookies.delete(STATE_COOKIE, { path: "/" });
  if (!code || !state || !expected || state !== expected) return back("La connexion a expiré, recommence.");

  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ client_id: config.clientId, client_secret: config.clientSecret, code }),
  });
  const { access_token: token } = (await tokenResponse.json()) as { access_token?: string };
  if (!token) return back("GitHub a refusé la connexion.");

  const userResponse = await fetch("https://api.github.com/user", {
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "sandes3-backoffice" },
  });
  const user = (await userResponse.json()) as { id?: number; login?: string };
  // The user's token is not kept: writes go through the server's own token.
  if (user.id !== config.adminId || !user.login) return back("Ce compte n'a pas accès au backoffice.");
  openSession(context, { id: user.id, login: user.login });
  return back();
};
