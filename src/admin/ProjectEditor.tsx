/** One project: French and English side by side, images, settings. */
import { marked } from "marked";
import { useState } from "preact/hooks";
import { ASSETS_DIR, CV_FILE, imageRef } from "../lib/admin/schemas";
import { api, prepareImage } from "./api";
import { patchFront, setBody, useWorkspace, type Project } from "./model";
import { slugify } from "./ProjectsTab";
import { Chips, ConfirmButton, Field, Grip, SortableList, Switch, TagInput, move } from "./ui";

const EN_TEMPLATE = (summary: string) => `---\nsummary: ${JSON.stringify(summary)}\n---\n\n`;

export function ProjectEditor({ slug, onClose, toast }: { slug: string; onClose: () => void; toast: (text: string) => void }) {
  const ws = useWorkspace();
  const project = ws.projects().find((p) => p.slug === slug);
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(0);
  if (!project) {
    return (
      <section class="tab">
        <button class="link back" onClick={onClose}>
          ← Projets
        </button>
        <p class="empty">Ce projet n'existe plus.</p>
      </section>
    );
  }
  const d = project.data;
  const en = project.en?.data ?? {};

  const fr = (values: Record<string, unknown>) => ws.setFile(project.path, patchFront(project.text, values));
  const enPatch = (values: Record<string, unknown>) => {
    const text = project.en?.text ?? EN_TEMPLATE(d.summary ?? "");
    ws.setFile(project.enPath, patchFront(text, values));
  };
  const frBody = (body: string) => ws.setFile(project.path, setBody(project.text, body));
  const enBody = (body: string) => ws.setFile(project.enPath, setBody(project.en?.text ?? EN_TEMPLATE(d.summary ?? ""), body));

  const upload = async (files: FileList | null, use: (refs: string[]) => void) => {
    if (!files?.length) return;
    setUploading((n) => n + files.length);
    const refs: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const image = await prepareImage(file);
        const { id } = await api.blob(image.data);
        const name = `${slugify(file.name.replace(/\.[^.]+$/, "")) || "image"}-${Date.now().toString(36)}.webp`;
        const path = `${ASSETS_DIR}${project.slug}/${name}`;
        ws.addBlob(path, { id, preview: image.preview });
        refs.push(imageRef(path));
      }
      use(refs);
    } catch (error) {
      toast(`Image non envoyée : ${(error as Error).message}`);
    } finally {
      setUploading((n) => Math.max(0, n - files.length));
    }
  };

  const gallery = d.gallery ?? [];
  const galleryAlts = en.galleryAlts ?? [];
  const setGallery = (next: { src: string; alt: string }[], alts: string[]) => {
    fr({ gallery: next });
    if (project.en || alts.some(Boolean)) enPatch({ galleryAlts: alts.slice(0, next.length) });
  };

  const remove = () => {
    const cv = ws.cv();
    const entries: [string, string | null][] = [
      [project.path, null],
      [project.enPath, null],
    ];
    if (cv.projects?.some((p) => p.slug === project.slug)) {
      entries.push([CV_FILE, `${JSON.stringify({ ...cv, projects: cv.projects.filter((p) => p.slug !== project.slug) }, null, 2)}\n`]);
    }
    ws.setFiles(entries.filter(([path, text]) => !(text === null && ws.file(path) === undefined)));
    toast(`« ${d.title} » sera supprimé à la prochaine publication.`);
    onClose();
  };

  return (
    <section class="tab editor">
      <button class="link back" onClick={onClose}>
        ← Projets
      </button>
      <header class="editor-head">
        <h2>{d.title || project.slug}</h2>
        {project.changed && (
          <>
            <span class="pill">Modifié, non publié</span>
            <button
              class="link"
              onClick={() => {
                ws.undo(project.path);
                ws.undo(project.enPath);
              }}
            >
              Annuler les modifications
            </button>
          </>
        )}
        <span class="spacer" />
        <a class="link" href={`/projects/${project.slug}/`} target="_blank" rel="noopener">
          Voir en ligne ↗
        </a>
      </header>
      {project.error && <p class="banner danger">Ce fichier ne se lit pas ({project.error}). Corrige-le sur GitHub.</p>}

      <div class="editor-cols">
        <div class="editor-main">
          <div class="block-head">
            <h3>Textes</h3>
            <span class="spacer" />
            <div class="chips">
              <button class={`chip${!preview ? " on" : ""}`} onClick={() => setPreview(false)}>
                Éditer
              </button>
              <button class={`chip${preview ? " on" : ""}`} onClick={() => setPreview(true)}>
                Aperçu
              </button>
            </div>
          </div>
          <div class="two">
            <div class="col">
              <p class="lang">Français</p>
              <Field label="Titre" value={d.title} onInput={(v) => fr({ title: v })} />
              <Field label="Résumé (carte et CV)" value={d.summary} area rows={3} onInput={(v) => fr({ summary: v })} />
              <Field label="Rôle" value={d.role} onInput={(v) => fr({ role: v })} />
              {preview ? (
                <div class="field">
                  <span class="field-label">Texte de la page</span>
                  <div class="prose" dangerouslySetInnerHTML={{ __html: marked.parse(project.body, { async: false }) as string }} />
                </div>
              ) : (
                <Field label="Texte de la page (Markdown)" value={project.body.replace(/^\n/, "")} area rows={14} onInput={(v) => frBody(`\n${v}`)} />
              )}
            </div>
            <div class="col">
              <p class="lang">English</p>
              <Field label="Title (vide = titre français)" value={en.title} onInput={(v) => enPatch({ title: v })} />
              <Field label="Summary" value={en.summary} area rows={3} onInput={(v) => enPatch({ summary: v })} />
              <Field label="Role" value={en.role} onInput={(v) => enPatch({ role: v })} />
              {preview ? (
                <div class="field">
                  <span class="field-label">Page text</span>
                  <div class="prose" dangerouslySetInnerHTML={{ __html: marked.parse(project.en?.body ?? "", { async: false }) as string }} />
                </div>
              ) : (
                <Field label="Page text (Markdown)" value={(project.en?.body ?? "").replace(/^\n/, "")} area rows={14} onInput={(v) => enBody(`\n${v}`)} />
              )}
            </div>
          </div>

          <div class="block-head">
            <h3>Images</h3>
            {uploading > 0 && <span class="muted-text">Envoi de {uploading} image(s)…</span>}
          </div>
          <div class="images">
            <div class="cover">
              <span class="field-label">Couverture</span>
              <Drop onFiles={(files) => upload(files, ([ref]) => fr({ cover: ref }))} single>
                {ws.imageUrl(d.cover) ? <img src={ws.imageUrl(d.cover)} alt="" /> : <span>Dépose une image ou clique</span>}
              </Drop>
              {d.cover && (
                <button class="link" onClick={() => fr({ cover: undefined, coverAlt: undefined })}>
                  Retirer la couverture
                </button>
              )}
              <Field label="Texte alternatif" value={d.coverAlt} onInput={(v) => fr({ coverAlt: v })} />
              <Field label="Alt text (English)" value={en.coverAlt} onInput={(v) => enPatch({ coverAlt: v })} />
            </div>
            <div class="gallery">
              <span class="field-label">Galerie (glisser pour réordonner)</span>
              <SortableList
                class="gallery-list"
                onSort={(from, to) => setGallery(move(gallery, from, to), move(galleryAlts.concat(Array(Math.max(0, gallery.length - galleryAlts.length)).fill("")), from, to))}
              >
                {gallery.map((g, i) => (
                  <div class="gallery-item" key={g.src}>
                    <Grip />
                    <img src={ws.imageUrl(g.src)} alt="" />
                    <div class="gallery-fields">
                      <input
                        value={g.alt}
                        placeholder="Texte alternatif"
                        onInput={(e) => setGallery(gallery.map((x, j) => (j === i ? { ...x, alt: e.currentTarget.value } : x)), galleryAlts)}
                      />
                      <input
                        value={galleryAlts[i] ?? ""}
                        placeholder="Alt text (English)"
                        onInput={(e) => {
                          const alts = gallery.map((_, j) => (j === i ? e.currentTarget.value : (galleryAlts[j] ?? "")));
                          enPatch({ galleryAlts: alts });
                        }}
                      />
                    </div>
                    <button
                      class="link danger"
                      onClick={() =>
                        setGallery(
                          gallery.filter((_, j) => j !== i),
                          galleryAlts.filter((_, j) => j !== i),
                        )
                      }
                    >
                      Retirer
                    </button>
                  </div>
                ))}
              </SortableList>
              <Drop onFiles={(files) => upload(files, (refs) => fr({ gallery: [...gallery, ...refs.map((src) => ({ src, alt: "" }))] }))}>
                <span>Dépose des images ici ou clique pour choisir</span>
                <small>JPG, PNG ou WebP, réduites à 2000 px et converties en WebP avant l'envoi</small>
              </Drop>
            </div>
          </div>
        </div>

        <aside class="editor-side">
          <h3>Réglages</h3>
          <Switch on={!!d.featured} label="Mis en avant sur l'accueil" onChange={(on) => fr({ featured: on ? true : undefined })} />
          <Switch on={d.visible !== false} label="Visible sur le site" onChange={(on) => fr({ visible: on ? undefined : false })} />
          <Chips label="Type" options={["École", "Personnel", "Freelance", "Hackathon"]} value={d.kind as "École"} onChange={(v) => fr({ kind: v })} />
          <Chips label="Statut" options={["Terminé", "En cours"]} value={(d.status ?? "Terminé") as "Terminé"} onChange={(v) => fr({ status: v === "Terminé" ? undefined : v })} />
          <Field label="Année" type="number" value={d.year} onInput={(v) => fr({ year: Number(v) || undefined })} />
          <Field label="Équipe" value={d.team} onInput={(v) => fr({ team: v })} placeholder="Solo, En équipe…" />
          <TagInput label="Technologies" values={d.stack ?? []} onChange={(v) => fr({ stack: v })} />
          <Field label="Dépôt (lien GitHub)" value={d.repo} onInput={(v) => fr({ repo: v.trim() })} placeholder="https://github.com/…" hint="Vide = dépôt privé" />
          <Field label="Démo (lien)" value={d.demo} onInput={(v) => fr({ demo: v.trim() })} placeholder="https://…" />
          {d.demo && <Field label="Libellé du bouton démo" value={d.demoLabel} onInput={(v) => fr({ demoLabel: v })} placeholder="Essayer la démo" />}
          <div class="danger-zone">
            <ConfirmButton label="Supprimer le projet" confirm="Clique encore pour confirmer la suppression" onConfirm={remove} />
            <small>Masquer le projet suffit souvent : il reste dans le dépôt.</small>
          </div>
        </aside>
      </div>
    </section>
  );
}

function Drop({ children, onFiles, single }: { children: preact.ComponentChildren; onFiles: (files: FileList | null) => void; single?: boolean }) {
  const [over, setOver] = useState(false);
  return (
    <label
      class={`drop${over ? " over" : ""}${single ? " single" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles(e.dataTransfer?.files ?? null);
      }}
    >
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple={!single} hidden onChange={(e) => onFiles(e.currentTarget.files)} />
      {children}
    </label>
  );
}

export type { Project };
