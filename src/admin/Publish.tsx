/** Publishing (one commit), its summary, and the history of publications. */
import { useEffect, useState } from "preact/hooks";
import { CV_FILE, PROFILE_FILE, PROJECTS_DIR, PROJECTS_EN_DIR, readFront, slugOf, validate } from "../lib/admin/schemas";
import { api, ApiError, type HistoryItem } from "./api";
import { useWorkspace, type Workspace } from "./model";
import { ConfirmButton } from "./ui";

interface Item {
  key: string;
  title: string;
  detail: string;
  paths: string[];
}

const front = (text: string | undefined) => {
  try {
    return text ? readFront(text) : {};
  } catch {
    return {};
  }
};

/** The pending changes in words, one line per project, the CV and the profile. */
export function describe(ws: Workspace): Item[] {
  const items = new Map<string, Item>();
  const add = (key: string, title: string, path: string, detail: string) => {
    const item = items.get(key) ?? { key, title, detail: "", paths: [] };
    item.paths.push(path);
    item.detail = [...new Set([...item.detail.split(", ").filter(Boolean), ...detail.split(", ")])].join(", ");
    items.set(key, item);
  };
  for (const [path, text] of Object.entries(ws.draft.files)) {
    const before = ws.snapshot.files[path];
    if (path === CV_FILE) add("cv", "CV, expériences et hackathons", path, "Modifiés");
    else if (path === PROFILE_FILE) {
      const was = JSON.parse(before ?? "{}") as { theme?: string };
      const now = JSON.parse(text ?? "{}") as { theme?: string };
      add("profile", "Profil", path, was.theme !== now.theme ? `Style par défaut : ${now.theme === "goth" ? "Goth" : "Sobre"}` : "Textes de l'accueil modifiés");
    }
    else if (path.startsWith(PROJECTS_DIR) || path.startsWith(PROJECTS_EN_DIR)) {
      const slug = slugOf(path);
      const fr = front(ws.file(PROJECTS_DIR + slug + ".md") ?? ws.snapshot.files[PROJECTS_DIR + slug + ".md"]);
      const title = String(fr.title ?? slug);
      if (text === null) add(slug, title, path, "Supprimé");
      else if (before === undefined && path.startsWith(PROJECTS_DIR)) add(slug, title, path, "Nouveau projet");
      else {
        const a = front(before);
        const b = front(text);
        const words: string[] = [];
        for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
          if (JSON.stringify(a[key]) === JSON.stringify(b[key])) continue;
          if (key === "order") words.push(`position ${a.order ?? "?"} → ${b.order ?? "?"}`);
          else if (key === "featured") words.push(b.featured ? "mis en avant" : "retiré des projets mis en avant");
          else if (key === "visible") words.push(b.visible === false ? "masqué" : "affiché");
          else if (["cover", "gallery", "coverAlt", "galleryAlts"].includes(key)) words.push("images");
          else if (["title", "summary", "role"].includes(key)) words.push(path.startsWith(PROJECTS_EN_DIR) ? "textes anglais" : "textes");
          else words.push("réglages");
        }
        if (text.split(/^---$/m).slice(2).join("---") !== (before ?? "").split(/^---$/m).slice(2).join("---"))
          words.push(path.startsWith(PROJECTS_EN_DIR) ? "texte de la page (anglais)" : "texte de la page");
        add(slug, title, path, words.join(", ") || "Modifié");
      }
    }
  }
  for (const path of Object.keys(ws.draft.blobs)) {
    const slug = path.split("/")[3];
    const fr = front(ws.file(PROJECTS_DIR + slug + ".md"));
    if (ws.changes().some((c) => c.path === path)) add(slug, String(fr.title ?? slug), path, "nouvelle image");
  }
  return [...items.values()];
}

export function PublishDialog({ onClose, onPublished }: { onClose: () => void; onPublished: (sha: string, cvChanged: boolean) => void }) {
  const ws = useWorkspace();
  const items = describe(ws);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; problems: string[] } | null>(null);
  const changes = ws.changes();
  const local = validate(
    changes.map((c) => c.path),
    ws.effectiveFiles(),
    ws.assets(),
  );

  const publish = async () => {
    setBusy(true);
    setError(null);
    try {
      const { sha } = await api.publish(ws.draft.base, message.trim() || items.map((i) => i.title).join(", ").slice(0, 100), changes);
      onPublished(sha, changes.some((c) => c.path === CV_FILE || c.path.startsWith(PROJECTS_DIR) || c.path.startsWith(PROJECTS_EN_DIR)));
    } catch (e) {
      setError({ text: (e as Error).message, problems: e instanceof ApiError ? e.problems : [] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="overlay" onClick={onClose}>
      <div class="dialog" role="dialog" aria-modal="true" aria-label="Publier" onClick={(e) => e.stopPropagation()}>
        <h2>
          Publier {items.length} changement{items.length > 1 ? "s" : ""}
        </h2>
        <ul class="changes">
          {items.map((item) => (
            <li>
              <span>
                <strong>{item.title}</strong>
                <small>{item.detail}</small>
              </span>
              <button class="link" onClick={() => item.paths.forEach((p) => ws.undo(p))}>
                Défaire
              </button>
            </li>
          ))}
        </ul>
        {local.length > 0 && (
          <div class="banner danger">
            À corriger avant de publier :
            <ul>
              {local.map((p) => (
                <li>{p}</li>
              ))}
            </ul>
          </div>
        )}
        <label class="field">
          <span class="field-label">Note de publication (facultatif)</span>
          <input value={message} maxLength={120} placeholder="Ex. : Réordonne les projets" onInput={(e) => setMessage(e.currentTarget.value)} />
        </label>
        <p class="hint">
          {ws.me.local
            ? "Mode local : les fichiers de ce dossier sont modifiés, rien n'est envoyé sur GitHub."
            : "Tout part en un seul commit sur main. Le site est à jour dans une minute environ ; tu peux annuler depuis l'historique."}
        </p>
        {error && (
          <div class="banner danger">
            {error.text}
            {error.problems.length > 0 && (
              <ul>
                {error.problems.map((p) => (
                  <li>{p}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div class="actions">
          <span class="spacer" />
          <button class="btn" onClick={onClose}>
            Annuler
          </button>
          <button class="btn btn-light" disabled={busy || !changes.length || local.length > 0} onClick={publish}>
            {busy ? "Publication…" : "Publier maintenant"}
          </button>
        </div>
      </div>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function HistoryPanel({ onClose, onReverted }: { onClose: () => void; onReverted: () => void }) {
  const ws = useWorkspace();
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [error, setError] = useState("");
  const load = () =>
    api
      .history()
      .then(setItems)
      .catch((e) => setError((e as Error).message));
  useEffect(() => {
    load();
  }, []);
  const reverted = new Set((items ?? []).map((i) => /\(([0-9a-f]{7})\)$/.exec(i.message)?.[1]).filter(Boolean));
  return (
    <div class="overlay" onClick={onClose}>
      <aside class="drawer" aria-label="Historique" onClick={(e) => e.stopPropagation()}>
        <div class="block-head">
          <h2>Historique</h2>
          <span class="spacer" />
          <button class="link" onClick={onClose}>
            Fermer
          </button>
        </div>
        <p class="hint">Chaque publication est un commit sur GitHub. « Annuler » crée un commit inverse : rien n'est perdu.</p>
        {ws.me.local && <p class="hint">Mode local : pas d'historique, utilise git.</p>}
        {error && <p class="banner danger">{error}</p>}
        {!items && !error && <p class="hint">Chargement…</p>}
        {items?.length === 0 && !ws.me.local && <p class="hint">Aucune publication depuis le backoffice pour l'instant.</p>}
        <ul class="history">
          {items?.map((item) => {
            const undone = reverted.has(item.sha.slice(0, 7));
            return (
              <li>
                <span class="row-meta">
                  {dateFormat.format(new Date(item.date))}
                  {undone && " · annulée"}
                </span>
                <strong>{item.message}</strong>
                <span class="history-actions">
                  <a class="link" href={item.url} target="_blank" rel="noopener">
                    Voir sur GitHub ↗
                  </a>
                  {!undone && !item.message.startsWith("Annule ") && (
                    <ConfirmButton
                      label="Annuler"
                      confirm="Clique encore pour annuler cette publication"
                      class="link"
                      onConfirm={async () => {
                        try {
                          await api.revert(item.sha);
                          onReverted();
                          load();
                        } catch (e) {
                          setError((e as Error).message);
                        }
                      }}
                    />
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
