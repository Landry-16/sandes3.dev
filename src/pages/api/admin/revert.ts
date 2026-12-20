import type { APIRoute } from "astro";
import { guard, json } from "../../../lib/admin/session";
import { ConflictError, getStore } from "../../../lib/admin/store";

export const prerender = false;

/** Undoes one publication of the backoffice with a new commit: nothing is lost. */
export const POST: APIRoute = async (context) => {
  const session = guard(context, { write: true });
  if (session instanceof Response) return session;
  const { sha } = (await context.request.json()) as { sha?: string };
  if (!sha || !/^[0-9a-f]{40}$/.test(sha)) return json({ error: "Publication inconnue." }, 400);
  try {
    return json({ sha: await getStore().revert(sha) });
  } catch (error) {
    if (error instanceof ConflictError) return json({ error: error.message }, 409);
    return json({ error: (error as Error).message }, 502);
  }
};
