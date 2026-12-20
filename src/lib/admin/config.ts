/**
 * Backoffice settings, read from the environment (Vercel > Project > Settings > Environment
 * Variables, or .env in development). See README, "Backoffice".
 */
const read = (key: string): string | undefined => process.env[key] ?? (import.meta.env[key] as string | undefined) ?? undefined;

export const config = {
  /** "owner/name" of the repository the backoffice commits to. */
  repo: read("ADMIN_REPO") ?? "Landry-16/sandes3.dev",
  branch: read("ADMIN_BRANCH") ?? "main",
  /** Numeric GitHub id of the only account allowed in (Landry-16). Ids never change, logins can. */
  adminId: Number(read("ADMIN_GITHUB_ID") ?? 180943498),
  /** GitHub OAuth App used to sign in. */
  clientId: read("ADMIN_GITHUB_CLIENT_ID"),
  clientSecret: read("ADMIN_GITHUB_CLIENT_SECRET"),
  /** Fine-grained token, "Contents: read and write" on the repository only. Never sent to the browser. */
  token: read("ADMIN_GITHUB_TOKEN"),
  /** Long random string that signs the session cookie. */
  sessionSecret: read("ADMIN_SESSION_SECRET"),
  /** Development only: read and write the files of this checkout, no sign-in. */
  local: import.meta.env.DEV && read("ADMIN_LOCAL") === "1",
};

/**
 * Public address of the site. On Vercel the request URL Astro sees says "localhost", so it can't be
 * used for the OAuth callback or the Origin check: the site URL (astro.config, SITE_URL) is used
 * instead, or ADMIN_ORIGIN (for a preview deployment, say). In development, the dev server's own URL.
 */
export function publicOrigin(requestUrl: URL): string {
  const fixed = read("ADMIN_ORIGIN");
  if (fixed) return new URL(fixed).origin;
  if (import.meta.env.DEV) return requestUrl.origin;
  return new URL(import.meta.env.SITE ?? "https://sandess.dev").origin;
}

export function missingSettings(): string[] {
  if (config.local) return [];
  const required = { ADMIN_GITHUB_CLIENT_ID: config.clientId, ADMIN_GITHUB_CLIENT_SECRET: config.clientSecret, ADMIN_GITHUB_TOKEN: config.token, ADMIN_SESSION_SECRET: config.sessionSecret };
  return Object.entries(required)
    .filter(([, value]) => !value)
    .map(([key]) => key);
}
