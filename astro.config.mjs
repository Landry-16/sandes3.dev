import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";
import sitemap from "@astrojs/sitemap";
import vercel from "@astrojs/vercel";

const site = process.env.SITE_URL ?? "https://sandess.dev";

export default defineConfig({
  site,
  // Every page stays static; only the backoffice API (src/pages/api/admin) runs on Vercel functions.
  adapter: vercel(),
  integrations: [preact(), sitemap({ filter: (page) => !page.includes("/admin") })],
  trailingSlash: "ignore",
  build: { format: "directory" },
  prefetch: { prefetchAll: true },
  redirects: {
    "/projets": "/projects",
    "/projets/[slug]": "/projects/[slug]",
  },
});
