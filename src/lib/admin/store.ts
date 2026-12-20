/**
 * Where the content lives: the GitHub repository (production), or this checkout's files
 * (development with ADMIN_LOCAL=1). The backoffice reads a snapshot, then writes every
 * change of a publication in a single commit.
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { config } from "./config";
import { ASSETS_DIR, CV_FILE, PROFILE_FILE, PROJECTS_DIR, PROJECTS_EN_DIR } from "./schemas";

export interface Snapshot {
  /** Commit the snapshot was read from. */
  head: string;
  /** Text files the backoffice edits, by path. */
  files: Record<string, string>;
  /** Every image path under src/assets/projects/. */
  assets: string[];
}

export type Change = { path: string; content: string } | { path: string; blob: string } | { path: string; delete: true };

export interface HistoryItem {
  sha: string;
  message: string;
  date: string;
  url: string;
}

export class ConflictError extends Error {}

const edited = (path: string) =>
  path === CV_FILE || path === PROFILE_FILE || ((path.startsWith(PROJECTS_DIR) || path.startsWith(PROJECTS_EN_DIR)) && path.endsWith(".md"));

export const PREFIX = "[admin] ";

export interface Store {
  snapshot(): Promise<Snapshot>;
  /** Stores an image (base64) ahead of the commit; returns an id to use in a change. */
  putBlob(base64: string): Promise<string>;
  commit(base: string, changes: Change[], message: string): Promise<string>;
  history(): Promise<HistoryItem[]>;
  revert(sha: string): Promise<string>;
}

// ---------------------------------------------------------------- GitHub

class GitHubStore implements Store {
  private async gh<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`https://api.github.com/repos/${config.repo}/${path}`, {
      ...init,
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${config.token}`,
        "x-github-api-version": "2022-11-28",
        "user-agent": "sandes3-backoffice",
        ...(init.body ? { "content-type": "application/json" } : {}),
      },
    });
    if (!response.ok) {
      const detail = await response.text();
      const error = new Error(`GitHub ${response.status} sur ${path} : ${detail.slice(0, 200)}`);
      if (response.status === 409 || response.status === 422) throw Object.assign(error, { status: response.status });
      throw error;
    }
    return (await response.json()) as T;
  }

  private async head(): Promise<{ sha: string; tree: string }> {
    const ref = await this.gh<{ object: { sha: string } }>(`git/ref/heads/${config.branch}`);
    const commit = await this.gh<{ tree: { sha: string } }>(`git/commits/${ref.object.sha}`);
    return { sha: ref.object.sha, tree: commit.tree.sha };
  }

  private tree(sha: string) {
    return this.gh<{ tree: { path: string; sha: string; type: string }[]; truncated: boolean }>(`git/trees/${sha}?recursive=1`);
  }

  async snapshot(): Promise<Snapshot> {
    const head = await this.head();
    const { tree } = await this.tree(head.tree);
    const wanted = tree.filter((e) => e.type === "blob" && edited(e.path));
    const files: Record<string, string> = {};
    // A few at a time, to stay well under GitHub's secondary rate limits.
    for (let i = 0; i < wanted.length; i += 12) {
      await Promise.all(
        wanted.slice(i, i + 12).map(async (e) => {
          const blob = await this.gh<{ content: string }>(`git/blobs/${e.sha}`);
          files[e.path] = Buffer.from(blob.content, "base64").toString("utf8");
        }),
      );
    }
    const assets = tree.filter((e) => e.type === "blob" && e.path.startsWith(ASSETS_DIR)).map((e) => e.path);
    return { head: head.sha, files, assets };
  }

  async putBlob(base64: string): Promise<string> {
    const blob = await this.gh<{ sha: string }>("git/blobs", { method: "POST", body: JSON.stringify({ content: base64, encoding: "base64" }) });
    return blob.sha;
  }

  /** Paths changed on the branch between two commits. */
  private async changedSince(base: string, head: string): Promise<Set<string>> {
    if (base === head) return new Set();
    const compare = await this.gh<{ files?: { filename: string; previous_filename?: string }[] }>(`compare/${base}...${head}`);
    return new Set((compare.files ?? []).flatMap((f) => [f.filename, f.previous_filename].filter(Boolean) as string[]));
  }

  private async write(head: { sha: string; tree: string }, entries: object[], message: string): Promise<string> {
    const tree = await this.gh<{ sha: string }>("git/trees", { method: "POST", body: JSON.stringify({ base_tree: head.tree, tree: entries }) });
    const commit = await this.gh<{ sha: string }>("git/commits", { method: "POST", body: JSON.stringify({ message, tree: tree.sha, parents: [head.sha] }) });
    try {
      await this.gh(`git/refs/heads/${config.branch}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha, force: false }) });
    } catch (error) {
      if ((error as { status?: number }).status === 422) throw new ConflictError("Le dépôt a changé pendant la publication, réessaie.");
      throw error;
    }
    return commit.sha;
  }

  async commit(base: string, changes: Change[], message: string): Promise<string> {
    const head = await this.head();
    const moved = await this.changedSince(base, head.sha);
    const clash = changes.filter((c) => moved.has(c.path)).map((c) => c.path);
    if (clash.length) throw new ConflictError(`Modifié ailleurs depuis ton ouverture du backoffice : ${clash.join(", ")}. Recharge la page.`);
    const entries = changes.map((c) =>
      "content" in c
        ? { path: c.path, mode: "100644", type: "blob", content: c.content }
        : "blob" in c
          ? { path: c.path, mode: "100644", type: "blob", sha: c.blob }
          : { path: c.path, mode: "100644", type: "blob", sha: null },
    );
    return this.write(head, entries, PREFIX + message);
  }

  async history(): Promise<HistoryItem[]> {
    const commits = await this.gh<{ sha: string; html_url: string; commit: { message: string; committer: { date: string } } }[]>(
      `commits?sha=${config.branch}&per_page=60`,
    );
    return commits
      .filter((c) => c.commit.message.startsWith(PREFIX))
      .map((c) => ({ sha: c.sha, message: c.commit.message.slice(PREFIX.length).split("\n")[0], date: c.commit.committer.date, url: c.html_url }));
  }

  async revert(sha: string): Promise<string> {
    const target = await this.gh<{
      commit: { message: string };
      parents: { sha: string }[];
      files: { filename: string; status: string; previous_filename?: string }[];
    }>(`commits/${sha}`);
    if (!target.commit.message.startsWith(PREFIX)) throw new Error("Seules les publications du backoffice peuvent être annulées.");
    const head = await this.head();
    const touched = target.files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean) as string[]);
    const moved = await this.changedSince(sha, head.sha);
    const clash = touched.filter((p) => moved.has(p));
    if (clash.length) throw new ConflictError(`Ces fichiers ont changé depuis : ${clash.join(", ")}. Annule d'abord les publications plus récentes.`);
    const parent = await this.gh<{ tree: { sha: string } }>(`git/commits/${target.parents[0].sha}`);
    const before = new Map((await this.tree(parent.tree.sha)).tree.map((e) => [e.path, e.sha]));
    const entries: object[] = [];
    for (const f of target.files) {
      const restore = (path: string) => entries.push({ path, mode: "100644", type: "blob", sha: before.get(path) ?? null });
      if (f.status === "added") entries.push({ path: f.filename, mode: "100644", type: "blob", sha: null });
      else if (f.status === "renamed" && f.previous_filename) {
        entries.push({ path: f.filename, mode: "100644", type: "blob", sha: null });
        restore(f.previous_filename);
      } else restore(f.filename);
    }
    const title = target.commit.message.slice(PREFIX.length).split("\n")[0];
    return this.write(head, entries, `${PREFIX}Annule « ${title} » (${sha.slice(0, 7)})`);
  }
}

// ---------------------------------------------------------------- Local files (development)

class LocalStore implements Store {
  private blobs = new Map<string, Buffer>();

  private async walk(dir: string): Promise<string[]> {
    const out: string[] = [];
    for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const path = `${dir}${entry.name}`;
      if (entry.isDirectory()) out.push(...(await this.walk(path + "/")));
      else out.push(path);
    }
    return out;
  }

  async snapshot(): Promise<Snapshot> {
    const paths = [...(await this.walk(PROJECTS_DIR)), ...(await this.walk(PROJECTS_EN_DIR)), CV_FILE, PROFILE_FILE].filter(edited);
    const files: Record<string, string> = {};
    for (const path of paths) {
      const text = await readFile(path, "utf8").catch(() => undefined);
      if (text !== undefined) files[path] = text;
    }
    return { head: "local", files, assets: await this.walk(ASSETS_DIR) };
  }

  async putBlob(base64: string): Promise<string> {
    const id = `local-${this.blobs.size + 1}-${Date.now()}`;
    this.blobs.set(id, Buffer.from(base64, "base64"));
    return id;
  }

  async commit(_base: string, changes: Change[]): Promise<string> {
    for (const c of changes) {
      const path = join(process.cwd(), c.path);
      if ("delete" in c) await rm(path, { force: true });
      else {
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, "content" in c ? c.content : this.blobs.get(c.blob)!);
      }
    }
    return "local";
  }

  async history(): Promise<HistoryItem[]> {
    return [];
  }

  async revert(): Promise<string> {
    throw new Error("Pas d'historique en mode local : utilise git.");
  }
}

let store: Store | undefined;
export const getStore = (): Store => (store ??= config.local ? new LocalStore() : new GitHubStore());
