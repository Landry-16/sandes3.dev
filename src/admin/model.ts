/**
 * The backoffice's working copy: the files read from the repository, plus the pending
 * changes (the draft), kept in this browser until they are published.
 */
import { createContext } from "preact";
import { useContext } from "preact/hooks";
import { isMap, parseDocument, type Document } from "yaml";
import {
  CV_FILE,
  PROFILE_FILE,
  PROJECTS_DIR,
  PROJECTS_EN_DIR,
  imagePath,
  readFront,
  slugOf,
  splitMarkdown,
} from "../lib/admin/schemas";
import type { Change, Me, Snapshot } from "./api";
import type { CvData } from "../data/cv";

export interface Draft {
  base: string;
  /** New text of a file, or null when it is deleted. */
  files: Record<string, string | null>;
  /** Images uploaded ahead of publication, by their future path. */
  blobs: Record<string, { id: string; preview: string }>;
}

export const emptyDraft = (base: string): Draft => ({ base, files: {}, blobs: {} });

const DRAFT_KEY = "sandes-backoffice-draft";
export const loadDraft = (base: string): Draft => {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
    if (saved && saved.files && saved.blobs) return { ...saved, base: saved.base || base };
  } catch {}
  return emptyDraft(base);
};
export const saveDraft = (draft: Draft) => {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Previews of many images can exceed the storage quota; the draft still lives in memory.
  }
};

export interface ProjectData {
  title: string;
  summary: string;
  year: number;
  kind: string;
  team: string;
  role?: string;
  stack: string[];
  status?: string;
  repo?: string;
  demo?: string;
  demoLabel?: string;
  cover?: string;
  coverAlt?: string;
  gallery?: { src: string; alt: string }[];
  featured?: boolean;
  order?: number;
  visible?: boolean;
}
export interface ProjectEnData {
  title?: string;
  summary?: string;
  role?: string;
  coverAlt?: string;
  galleryAlts?: string[];
}

export interface Project {
  slug: string;
  path: string;
  enPath: string;
  text: string;
  data: ProjectData;
  body: string;
  en: { text: string; data: ProjectEnData; body: string } | null;
  error?: string;
  changed: boolean;
}

/** Replaces some front matter keys, keeping the file's layout; undefined or "" removes a key. */
export function patchFront(text: string, patch: Record<string, unknown>): string {
  const parts = splitMarkdown(text) ?? { front: "", body: `\n${text}` };
  const doc = parseDocument(parts.front) as Document;
  const before = (doc.toJS() ?? {}) as Record<string, unknown>;
  let touched = false;
  for (const [key, value] of Object.entries(patch)) {
    const empty = value === undefined || value === "" || (Array.isArray(value) && value.length === 0 && key !== "stack");
    if (empty) {
      if (key in before) {
        doc.delete(key);
        touched = true;
      }
      continue;
    }
    if (JSON.stringify(before[key]) === JSON.stringify(value)) continue;
    const flow = Array.isArray(value) && value.every((v) => typeof v === "string") && key !== "galleryAlts";
    const node = doc.createNode(value, { flow });
    if (!doc.contents || !isMap(doc.contents)) doc.contents = doc.createNode({}) as never;
    doc.set(key, node);
    touched = true;
  }
  if (!touched) return text;
  return `---\n${doc.toString({ lineWidth: 0, flowCollectionPadding: false }).trimEnd()}\n---\n${parts.body}`;
}

export function setBody(text: string, body: string): string {
  const parts = splitMarkdown(text);
  if (!parts) return text;
  return `---\n${parts.front}\n---\n${body}`;
}

export const newProjectText = (title: string, year: number, order: number) =>
  `---\ntitle: ${JSON.stringify(title)}\nsummary: ""\nyear: ${year}\nkind: Personnel\nteam: Solo\nstack: []\norder: ${order}\nvisible: false\n---\n\n`;

export class Workspace {
  constructor(
    public me: Me,
    public snapshot: Snapshot,
    public draft: Draft,
    private update: (draft: Draft) => void,
  ) {}

  file(path: string): string | undefined {
    if (path in this.draft.files) return this.draft.files[path] ?? undefined;
    return this.snapshot.files[path];
  }

  setFile(path: string, text: string | null) {
    const files = { ...this.draft.files };
    if (text === (this.snapshot.files[path] ?? null)) delete files[path];
    else files[path] = text;
    this.commit({ ...this.draft, files });
  }

  /** Several files at once (one re-render). */
  setFiles(entries: [string, string | null][]) {
    const files = { ...this.draft.files };
    for (const [path, text] of entries) {
      if (text === (this.snapshot.files[path] ?? null)) delete files[path];
      else files[path] = text;
    }
    this.commit({ ...this.draft, files });
  }

  addBlob(path: string, blob: { id: string; preview: string }) {
    this.commit({ ...this.draft, blobs: { ...this.draft.blobs, [path]: blob } });
  }

  undo(path: string) {
    const files = { ...this.draft.files };
    const blobs = { ...this.draft.blobs };
    delete files[path];
    delete blobs[path];
    this.commit({ ...this.draft, files, blobs });
  }

  private commit(draft: Draft) {
    this.draft = draft;
    this.update(draft);
  }

  /** URL to show an image of the repository, or one uploaded in the draft. */
  imageUrl(ref: string | undefined): string | undefined {
    if (!ref) return undefined;
    const path = imagePath(ref);
    if (!path) return undefined;
    const blob = this.draft.blobs[path];
    if (blob) return blob.preview;
    if (this.me.local) return `/${path}`;
    return `https://raw.githubusercontent.com/${this.me.repo}/${this.snapshot.head}/${path}`;
  }

  photoUrl(): string {
    return this.me.local ? "/scripts/cv/photo.jpg" : `https://raw.githubusercontent.com/${this.me.repo}/${this.snapshot.head}/scripts/cv/photo.jpg`;
  }

  assets(): Set<string> {
    return new Set([...this.snapshot.assets, ...Object.keys(this.draft.blobs)]);
  }

  projects(): Project[] {
    const paths = new Set([...Object.keys(this.snapshot.files), ...Object.keys(this.draft.files)]);
    const list: Project[] = [];
    for (const path of paths) {
      if (!path.startsWith(PROJECTS_DIR) || !path.endsWith(".md")) continue;
      const text = this.file(path);
      if (text === undefined) continue;
      const slug = slugOf(path);
      const enPath = `${PROJECTS_EN_DIR}${slug}.md`;
      const enText = this.file(enPath);
      let data = {} as ProjectData;
      let error: string | undefined;
      try {
        data = readFront(text) as unknown as ProjectData;
      } catch (e) {
        error = (e as Error).message;
      }
      let en: Project["en"] = null;
      if (enText !== undefined) {
        try {
          en = { text: enText, data: readFront(enText) as ProjectEnData, body: splitMarkdown(enText)?.body ?? "" };
        } catch {}
      }
      list.push({
        slug,
        path,
        enPath,
        text,
        data,
        body: splitMarkdown(text)?.body ?? "",
        en,
        error,
        changed: path in this.draft.files || enPath in this.draft.files || Object.keys(this.draft.blobs).some((b) => b.includes(`/projects/${slug}/`)),
      });
    }
    return list.sort((a, b) => (a.data.order ?? 100) - (b.data.order ?? 100) || (b.data.year ?? 0) - (a.data.year ?? 0));
  }

  cv(): CvData {
    return JSON.parse(this.file(CV_FILE) ?? "{}") as CvData;
  }
  setCv(cv: CvData) {
    this.setFile(CV_FILE, `${JSON.stringify(cv, null, 2)}\n`);
  }

  profile(): { theme?: string; fr: Record<string, string>; en: Record<string, string> } {
    return JSON.parse(this.file(PROFILE_FILE) ?? '{"fr":{},"en":{}}');
  }
  setProfile(profile: unknown) {
    this.setFile(PROFILE_FILE, `${JSON.stringify(profile, null, 2)}\n`);
  }

  /** Every pending change, as the API expects them. */
  changes(): Change[] {
    const out: Change[] = [];
    for (const [path, text] of Object.entries(this.draft.files)) out.push(text === null ? { path, delete: true } : { path, content: text });
    // Only images still used by a file are sent.
    const used = Object.values({ ...this.snapshot.files, ...this.draft.files }).join("\n");
    for (const [path, blob] of Object.entries(this.draft.blobs)) if (used.includes(path.slice("src/".length))) out.push({ path, blob: blob.id });
    return out;
  }

  /** Files after the draft, for validation. */
  effectiveFiles(): Record<string, string> {
    const files = { ...this.snapshot.files };
    for (const [path, text] of Object.entries(this.draft.files)) {
      if (text === null) delete files[path];
      else files[path] = text;
    }
    return files;
  }
}

export const WorkspaceContext = createContext<Workspace | null>(null);
export const useWorkspace = () => useContext(WorkspaceContext)!;

