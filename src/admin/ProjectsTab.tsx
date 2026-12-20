/** The list of portfolio projects: drag to reorder, switches for "featured" and "visible". */
import { useState } from "preact/hooks";
import { PROJECTS_DIR, SLUG } from "../lib/admin/schemas";
import { newProjectText, patchFront, useWorkspace, type Project } from "./model";
import { Grip, SortableList, Switch, move } from "./ui";

type Filter = "all" | "featured" | "hidden";

export const slugify = (title: string) =>
  title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

export function ProjectsTab({ onOpen }: { onOpen: (slug: string) => void }) {
  const ws = useWorkspace();
  const projects = ws.projects();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const q = query.trim().toLowerCase();
  const shown = projects.filter((p) => {
    if (filter === "featured" && !p.data.featured) return false;
    if (filter === "hidden" && p.data.visible !== false) return false;
    if (!q) return true;
    return [p.data.title, ...(p.data.stack ?? []), p.data.kind, String(p.data.year)].join(" ").toLowerCase().includes(q);
  });
  const filtered = shown.length !== projects.length;

  const patch = (p: Project, values: Record<string, unknown>) => ws.setFile(p.path, patchFront(p.text, values));

  const reorder = (from: number, to: number) => {
    const next = move(projects, from, to);
    ws.setFiles(next.map((p, i) => [p.path, patchFront(p.text, { order: i + 1 })] as [string, string]));
  };

  const create = () => {
    const title = newTitle.trim();
    const slug = slugify(title);
    if (!title || !SLUG.test(slug)) return;
    if (ws.file(`${PROJECTS_DIR}${slug}.md`) !== undefined) {
      onOpen(slug);
      return;
    }
    const order = Math.max(0, ...projects.map((p) => p.data.order ?? 0)) + 1;
    ws.setFile(`${PROJECTS_DIR}${slug}.md`, newProjectText(title, new Date().getFullYear(), order));
    setAdding(false);
    setNewTitle("");
    onOpen(slug);
  };

  const count = (f: Filter) => projects.filter((p) => (f === "featured" ? p.data.featured : f === "hidden" ? p.data.visible === false : true)).length;

  return (
    <section class="tab">
      <div class="toolbar">
        <input class="search" type="search" placeholder="Rechercher un projet ou une techno" value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
        <div class="chips">
          {(
            [
              ["all", "Tous"],
              ["featured", "Mis en avant"],
              ["hidden", "Masqués"],
            ] as [Filter, string][]
          ).map(([f, label]) => (
            <button type="button" class={`chip${filter === f ? " on" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {label} ({count(f)})
            </button>
          ))}
        </div>
        <span class="spacer" />
        {adding ? (
          <form
            class="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              create();
            }}
          >
            <input autoFocus placeholder="Nom du projet" value={newTitle} onInput={(e) => setNewTitle(e.currentTarget.value)} />
            <button class="btn btn-light" type="submit" disabled={!slugify(newTitle)}>
              Créer
            </button>
            <button class="link" type="button" onClick={() => setAdding(false)}>
              Annuler
            </button>
          </form>
        ) : (
          <button class="btn" type="button" onClick={() => setAdding(true)}>
            + Ajouter un projet
          </button>
        )}
      </div>
      <p class="hint">
        {filtered
          ? "Le glisser-déposer est désactivé pendant une recherche ou un filtre : affiche « Tous » pour réordonner."
          : "Glisse une ligne par sa poignée pour changer l'ordre sur le site : la première ligne s'affiche en premier. L'accueil montre les six premiers projets mis en avant."}
      </p>
      <SortableList class="rows" onSort={reorder} disabled={filtered}>
        {shown.map((p) => (
          <div class={`row${p.data.visible === false ? " muted" : ""}`} key={p.slug} onClick={() => onOpen(p.slug)}>
            {!filtered && <Grip />}
            <span class="thumb">{ws.imageUrl(p.data.cover) ? <img src={ws.imageUrl(p.data.cover)} alt="" loading="lazy" /> : <span>{p.data.title?.slice(0, 1)}</span>}</span>
            <span class="row-text">
              <span class="row-title">
                {p.data.title || p.slug}
                {p.changed && <span class="pill">Non publié</span>}
                {p.error && <span class="pill danger">Fichier illisible</span>}
              </span>
              <span class="row-meta">{[p.data.year, p.data.kind, (p.data.stack ?? []).slice(0, 4).join(", ")].filter(Boolean).join(" · ")}</span>
            </span>
            <Switch on={!!p.data.featured} label="Mis en avant" onChange={(on) => patch(p, { featured: on ? true : undefined })} />
            <Switch on={p.data.visible !== false} label="Visible" onChange={(on) => patch(p, { visible: on ? undefined : false })} />
            <span class="chevron" aria-hidden="true">›</span>
          </div>
        ))}
      </SortableList>
      {!shown.length && <p class="empty">Aucun projet ne correspond.</p>}
    </section>
  );
}
