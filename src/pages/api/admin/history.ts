import type { APIRoute } from "astro";
import { guard, json } from "../../../lib/admin/session";
import { getStore } from "../../../lib/admin/store";

export const prerender = false;

export const GET: APIRoute = async (context) => {
  const session = guard(context);
  if (session instanceof Response) return session;
  try {
    return json(await getStore().history());
  } catch (error) {
    return json({ error: (error as Error).message }, 502);
  }
};
