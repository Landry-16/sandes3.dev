import type { APIRoute } from "astro";
import { guard, json } from "../../../lib/admin/session";
import { getStore } from "../../../lib/admin/store";

export const prerender = false;

const MAX_BYTES = 3 * 1024 * 1024;

/** Stores one image (already resized in the browser) until the next publication uses it. */
export const POST: APIRoute = async (context) => {
  const session = guard(context, { write: true });
  if (session instanceof Response) return session;
  const { data } = (await context.request.json()) as { data?: string };
  if (typeof data !== "string" || !/^[A-Za-z0-9+/=]+$/.test(data)) return json({ error: "Image illisible." }, 400);
  if ((data.length * 3) / 4 > MAX_BYTES) return json({ error: "Image trop lourde (3 Mo au plus après réduction)." }, 413);
  const bytes = Buffer.from(data, "base64");
  const isImage =
    (bytes[0] === 0xff && bytes[1] === 0xd8) || // JPEG
    bytes.subarray(0, 4).toString("hex") === "89504e47" || // PNG
    (bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP");
  if (!isImage) return json({ error: "Seules les images JPEG, PNG et WebP sont acceptées." }, 415);
  try {
    return json({ id: await getStore().putBlob(data) });
  } catch (error) {
    return json({ error: (error as Error).message }, 502);
  }
};
