/**
 * What the backoffice may write, and the rules every file must follow before it is
 * committed. Used by the server (src/pages/api/admin/publish.ts) and by the backoffice
 * itself, so errors show up before publishing. Mirrors src/content.config.ts.
 */
import { z } from "astro/zod";
import { parseDocument } from "yaml";

export const PROJECTS_DIR = "src/content/projects/";
export const PROJECTS_EN_DIR = "src/content/projects-en/";
export const ASSETS_DIR = "src/assets/projects/";
export const CV_FILE = "src/data/cv.json";
export const PROFILE_FILE = "src/data/profile.json";

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE_FILE = /^[a-z0-9][a-z0-9._-]*\.(?:jpe?g|png|webp|avif)$/i;

export type FileKind = "project" | "projectEn" | "image" | "cv" | "profile";

/** The kind of a path the backoffice may write, or null for anything else. */
export function kindOf(path: string): FileKind | null {
  if (path === CV_FILE) return "cv";
  if (path === PROFILE_FILE) return "profile";
  const project = (dir: string) => path.startsWith(dir) && SLUG.test(path.slice(dir.length).replace(/\.md$/, "")) && path.endsWith(".md");
  if (project(PROJECTS_DIR)) return "project";
  if (project(PROJECTS_EN_DIR)) return "projectEn";
  if (path.startsWith(ASSETS_DIR)) {
    const [slug, file, ...rest] = path.slice(ASSETS_DIR.length).split("/");
    if (rest.length === 0 && slug && file && SLUG.test(slug) && IMAGE_FILE.test(file)) return "image";
  }
  return null;
}

export const slugOf = (path: string) => path.split("/").pop()!.replace(/\.md$/, "");

/** "../../assets/projects/x/a.jpg" in a project file, as a path from the repository root. */
export const imagePath = (ref: string) => (ref.startsWith("../../assets/") ? `src/${ref.slice("../../".length)}` : null);
export const imageRef = (path: string) => `../../${path.slice("src/".length)}`;

const url = z.string().url();
const imageRefSchema = z.string().refine((v) => imagePath(v) !== null, "chemin d'image inattendu");

export const projectSchema = z
  .object({
    title: z.string().min(1, "titre vide"),
    summary: z.string().min(1, "résumé vide"),
    year: z.number().int().min(2000).max(2100),
    kind: z.enum(["École", "Personnel", "Freelance", "Hackathon"]),
    team: z.string().min(1, "équipe vide"),
    role: z.string().optional(),
    stack: z.array(z.string().min(1)).min(1, "au moins une technologie"),
    status: z.enum(["Terminé", "En cours"]).optional(),
    repo: url.optional(),
    demo: url.optional(),
    demoLabel: z.string().optional(),
    links: z.array(z.object({ label: z.string(), url })).optional(),
    cover: imageRefSchema.optional(),
    coverAlt: z.string().optional(),
    gallery: z.array(z.object({ src: imageRefSchema, alt: z.string() })).optional(),
    featured: z.boolean().optional(),
    order: z.number().optional(),
    visible: z.boolean().optional(),
  })
  .strict();

export const projectEnSchema = z
  .object({
    title: z.string().optional(),
    summary: z.string().min(1, "summary vide"),
    role: z.string().optional(),
    coverAlt: z.string().optional(),
    galleryAlts: z.array(z.string()).optional(),
  })
  .strict();

const cvEntry = z.object({ period: z.string(), title: z.string(), place: z.string(), summary: z.string(), details: z.array(z.string()).optional() });
const cvLang = z.object({
  role: z.string(),
  goal: z.string(),
  summary: z.string(),
  experience: z.array(cvEntry),
  education: z.array(cvEntry),
  associative: z.array(cvEntry),
  skills: z.array(z.object({ label: z.string(), value: z.string() })),
  interests: z.string(),
});
const opt = z.string().optional();
export const cvSchema = z.object({
  projects: z.array(
    z.object({ slug: z.string().regex(SLUG), title: opt, titleEn: opt, tag: opt, tagEn: opt, stack: z.array(z.string()).optional(), line: opt, lineEn: opt }),
  ),
  hackathons: z.array(z.object({ title: z.string().min(1), titleEn: opt, result: z.string(), resultEn: opt, date: z.string(), dateEn: opt, line: opt, lineEn: opt, place: opt, organizers: opt, organizersEn: opt, project: opt })),
  fr: cvLang,
  en: cvLang,
});

const profileLang = z.object({ role: z.string().min(1), tagline: z.string().min(1), availability: z.string().min(1) });
export const profileSchema = z.object({ theme: z.enum(["sobre", "goth"]).optional(), fr: profileLang, en: profileLang });

/** Splits a Markdown file into its front matter (YAML text) and body. */
export function splitMarkdown(text: string): { front: string; body: string } | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  return match ? { front: match[1], body: match[2] } : null;
}

export function readFront(text: string): Record<string, unknown> {
  const parts = splitMarkdown(text);
  if (!parts) throw new Error("en-tête --- manquant");
  const doc = parseDocument(parts.front);
  if (doc.errors.length) throw new Error(doc.errors[0].message);
  return (doc.toJS() ?? {}) as Record<string, unknown>;
}

const issues = (error: z.ZodError) => error.issues.map((i) => `${i.path.join(".") || "fichier"} : ${i.message}`);

/**
 * Checks every changed path against the whole repository as it will be after the commit.
 * `files` holds the text files after the change, `assets` every image path that will exist.
 * Returns a list of readable problems, empty when all is well.
 */
export function validate(changed: string[], files: Record<string, string>, assets: Set<string>): string[] {
  const problems: string[] = [];
  for (const path of changed) {
    const kind = kindOf(path);
    const where = path.replace(/^src\//, "");
    if (!kind) {
      problems.push(`${where} : ce fichier ne peut pas être modifié depuis le backoffice.`);
      continue;
    }
    const text = files[path];
    if (text === undefined || kind === "image") continue; // deleted file, or an image (checked through its users)
    try {
      if (kind === "project") {
        const parsed = projectSchema.safeParse(readFront(text));
        if (!parsed.success) issues(parsed.error).forEach((m) => problems.push(`${where} : ${m}`));
        else {
          const refs = [parsed.data.cover, ...(parsed.data.gallery ?? []).map((g) => g.src)].filter(Boolean) as string[];
          for (const ref of refs) if (!assets.has(imagePath(ref)!)) problems.push(`${where} : image introuvable (${ref}).`);
        }
      } else if (kind === "projectEn") {
        if (files[PROJECTS_DIR + slugOf(path) + ".md"] === undefined) problems.push(`${where} : pas de projet français du même nom.`);
        const parsed = projectEnSchema.safeParse(readFront(text));
        if (!parsed.success) issues(parsed.error).forEach((m) => problems.push(`${where} : ${m}`));
      } else if (kind === "cv") {
        const parsed = cvSchema.safeParse(JSON.parse(text));
        if (!parsed.success) issues(parsed.error).forEach((m) => problems.push(`CV : ${m}`));
        else
          for (const p of parsed.data.projects)
            if (files[PROJECTS_DIR + p.slug + ".md"] === undefined) problems.push(`CV : le projet « ${p.slug} » n'existe plus.`);
      } else if (kind === "profile") {
        const parsed = profileSchema.safeParse(JSON.parse(text));
        if (!parsed.success) issues(parsed.error).forEach((m) => problems.push(`Profil : ${m}`));
      }
    } catch (error) {
      problems.push(`${where} : ${(error as Error).message}`);
    }
  }
  // A project deleted while the CV still lists it.
  const cvText = files[CV_FILE];
  if (cvText && !changed.includes(CV_FILE)) {
    try {
      for (const p of (JSON.parse(cvText) as { projects: { slug: string }[] }).projects)
        if (files[PROJECTS_DIR + p.slug + ".md"] === undefined) problems.push(`CV : retirez « ${p.slug} » du CV avant de supprimer le projet.`);
    } catch {}
  }
  return problems;
}
