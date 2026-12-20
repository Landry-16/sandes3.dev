import type { APIRoute } from "astro";
import { config, publicOrigin } from "../../../lib/admin/config";
import { cookieOptions, json, randomState, STATE_COOKIE } from "../../../lib/admin/session";

export const prerender = false;

/** Sends the visitor to GitHub to sign in, with a one-time state against forged callbacks. */
export const GET: APIRoute = (context) => {
  if (config.local) return context.redirect("/admin/");
  if (!config.clientId) return json({ error: "ADMIN_GITHUB_CLIENT_ID manquant." }, 503);
  const state = randomState();
  context.cookies.set(STATE_COOKIE, state, cookieOptions(600));
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", `${publicOrigin(context.url)}/api/admin/callback`);
  url.searchParams.set("state", state);
  url.searchParams.set("allow_signup", "false");
  // No scope: only the public profile is read, to learn who signed in.
  return context.redirect(url.href);
};
