import type { APIRoute } from "astro";
import { kindOf, validate } from "../../../lib/admin/schemas";
import { guard, json } from "../../../lib/admin/session";
import { ConflictError, getStore, type Change } from "../../../lib/admin/store";

export const prerender = false;

/**
 * Publishes every pending change in one commit on the branch, after checking each file
 * against the site's rules. Vercel then deploys that commit.
 */
export const POST: APIRoute = async (context) => {
  const session = guard(context, { write: true });
  if (session instanceof Response) return session;
  const body = (await context.request.json()) as { base?: string; message?: string; changes?: Change[] };
  const changes = body.changes ?? [];
  if (!body.base || !changes.length) return json({ error: "Rien à publier." }, 400);
  if (changes.length > 200) return json({ error: "Trop de changements d'un coup." }, 400);
  const message = (body.message ?? "").trim().slice(0, 120) || "Met à jour le contenu";

  for (const c of changes) {
    const kind = kindOf(c.path);
    if (!kind) return json({ error: `${c.path} ne peut pas être modifié depuis le backoffice.` }, 400);
    if (kind === "image" && "content" in c) return json({ error: `${c.path} : une image passe par l'envoi d'images.` }, 400);
    if (kind !== "image" && "blob" in c) return json({ error: `${c.path} : texte attendu.` }, 400);
  }

  const store = getStore();
  try {
    // Check the files as they will be after the commit.
    const snapshot = await store.snapshot();
    const files = { ...snapshot.files };
    const assets = new Set(snapshot.assets);
    for (const c of changes) {
      if ("delete" in c) {
        delete files[c.path];
        assets.delete(c.path);
      } else if ("content" in c) files[c.path] = c.content;
      else assets.add(c.path);
    }
    const problems = validate(
      changes.map((c) => c.path),
      files,
      assets,
    );
    if (problems.length) return json({ error: "Certains fichiers ne sont pas valides.", problems }, 422);
    const sha = await store.commit(body.base, changes, message);
    return json({ sha });
  } catch (error) {
    if (error instanceof ConflictError) return json({ error: error.message }, 409);
    return json({ error: (error as Error).message }, 502);
  }
};
