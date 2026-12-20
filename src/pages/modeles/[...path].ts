import type { APIRoute } from "astro";

// Old address of the site templates (public/templates). A catch-all redirect can't be static, so it runs on demand.
export const prerender = false;

export const GET: APIRoute = ({ params, url }) =>
  new Response(null, { status: 301, headers: { location: `/templates/${params.path ?? ""}${url.search}` } });
