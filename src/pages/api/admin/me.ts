import type { APIRoute } from "astro";
import { config } from "../../../lib/admin/config";
import { guard, json } from "../../../lib/admin/session";

export const prerender = false;

export const GET: APIRoute = (context) => {
  const session = guard(context);
  if (session instanceof Response) return session;
  return json({ login: session.login, repo: config.repo, branch: config.branch, local: config.local });
};
