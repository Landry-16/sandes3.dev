/** The backoffice app: sign-in, tabs, the draft kept in the browser, publishing and history. */
import { useCallback, useEffect, useMemo, useState } from "preact/hooks";
import { api, ApiError, type Me, type Snapshot } from "./api";
import { CvTab, ExperiencesTab, HackathonsTab, ProfileTab } from "./CvTabs";
import { emptyDraft, loadDraft, saveDraft, Workspace, WorkspaceContext, type Draft } from "./model";
import { ProjectEditor } from "./ProjectEditor";
import { ProjectsTab } from "./ProjectsTab";
import { describe, HistoryPanel, PublishDialog } from "./Publish";

type Tab = "projects" | "hackathons" | "experiences" | "cv" | "profile";
const TABS: [Tab, string][] = [
  ["projects", "Projets"],
  ["hackathons", "Hackathons"],
  ["experiences", "Expériences"],
  ["cv", "CV"],
  ["profile", "Profil et style"],
];

/** The route lives in the hash, so a reload keeps the open tab or project. */
function useRoute(): [string, (r: string) => void] {
  const read = () => decodeURIComponent(location.hash.slice(1)) || "projects";
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return [route, (r) => (location.hash = r)];
}

function Login({ error }: { error?: string }) {
  return (
    <main class="login">
      <p class="brand">Sandes</p>
      <h1>Backoffice</h1>
      <p class="hint">Réservé au propriétaire du portfolio. Tes modifications sont publiées dans le dépôt GitHub, en un commit à chaque fois.</p>
      {error && <p class="banner danger">{error}</p>}
      <a class="btn btn-light big" href="/api/admin/login">
        <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
          <path
            fill="currentColor"
            d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
          />
        </svg>
        Se connecter avec GitHub
      </a>
    </main>
  );
}

export default function App() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [fatal, setFatal] = useState("");
  const [route, go] = useRoute();
  const [publishing, setPublishing] = useState(false);
  const [showHistory, setHistory] = useState(false);
  const [toastText, setToastText] = useState("");
  const loginError = useMemo(() => new URLSearchParams(location.search).get("erreur")?.slice(0, 200) ?? undefined, []);

  const toast = useCallback((text: string) => setToastText(text), []);
  useEffect(() => {
    if (!toastText) return;
    const timer = setTimeout(() => setToastText(""), 6000);
    return () => clearTimeout(timer);
  }, [toastText]);

  const load = async (keepDraft = true) => {
    const snap = await api.content();
    setSnapshot(snap);
    // A draft started on an older version is kept: publishing checks the touched files for conflicts.
    setDraft((current) => (keepDraft ? (current ?? loadDraft(snap.head)) : emptyDraft(snap.head)));
  };

  useEffect(() => {
    api
      .me()
      .then(async (m) => {
        setMe(m);
        if (loginError) history.replaceState(null, "", location.pathname + location.hash);
        await load();
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) setMe(null);
        else setFatal((e as Error).message);
      });
  }, []);

  // Warn before leaving with unpublished changes.
  const pending = draft ? Object.keys(draft.files).length + Object.keys(draft.blobs).length : 0;
  useEffect(() => {
    if (!pending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [pending]);

  const ws = useMemo(
    () =>
      me && snapshot && draft
        ? new Workspace(me, snapshot, draft, (next) => {
            saveDraft(next);
            setDraft(next);
          })
        : null,
    [me, snapshot, draft],
  );

  if (fatal)
    return (
      <main class="login">
        <h1>Backoffice</h1>
        <p class="banner danger">{fatal}</p>
        <button class="btn" onClick={() => location.reload()}>
          Réessayer
        </button>
      </main>
    );
  if (me === null) return <Login error={loginError} />;
  if (!ws)
    return (
      <main class="login">
        <p class="hint">Chargement du contenu…</p>
      </main>
    );

  const items = describe(ws);
  const [tab, slug] = route.startsWith("projects/") ? ["projects", route.slice("projects/".length)] : [route, ""];
  const current = (TABS.some(([t]) => t === tab) ? tab : "projects") as Tab;

  const published = async (sha: string, cvChanged: boolean) => {
    setPublishing(false);
    saveDraft(emptyDraft(sha));
    await load(false);
    toast(
      ws.me.local
        ? "Fichiers enregistrés dans le dossier local."
        : `Publié (${sha.slice(0, 7)}). Le site sera à jour dans une minute environ${cvChanged ? ", les PDF du CV dans deux" : ""}.`,
    );
  };

  return (
    <WorkspaceContext.Provider value={ws}>
      <header class="topbar">
        <a class="brand" href="#projects">
          Sandes <span>backoffice</span>
        </a>
        <nav class="tabs" aria-label="Sections">
          {TABS.map(([t, label]) => (
            <a href={`#${t}`} class={current === t ? "on" : ""} aria-current={current === t ? "page" : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <span class="spacer" />
        {ws.me.local && <span class="pill">Mode local</span>}
        <button class="link" onClick={() => setHistory(true)}>
          Historique
        </button>
        <a class="link" href="/" target="_blank" rel="noopener">
          Voir le site ↗
        </a>
        <button class="btn btn-light" disabled={!items.length} onClick={() => setPublishing(true)}>
          Publier{items.length ? ` (${items.length})` : ""}
        </button>
        {!ws.me.local && (
          <button
            class="link"
            title={`Connecté : ${ws.me.login}`}
            onClick={async () => {
              await api.logout().catch(() => {});
              location.href = "/admin";
            }}
          >
            Déconnexion
          </button>
        )}
      </header>

      <main class="content">
        {current === "projects" && (slug && ws.projects().some((p) => p.slug === slug) ? <ProjectEditor slug={slug} onClose={() => go("projects")} toast={toast} /> : <ProjectsTab onOpen={(s) => go(`projects/${s}`)} />)}
        {current === "hackathons" && <HackathonsTab />}
        {current === "experiences" && <ExperiencesTab />}
        {current === "cv" && <CvTab />}
        {current === "profile" && <ProfileTab />}
      </main>

      {publishing && <PublishDialog onClose={() => setPublishing(false)} onPublished={published} />}
      {showHistory && (
        <HistoryPanel
          onClose={() => setHistory(false)}
          onReverted={() => {
            toast("Publication annulée. Le site sera à jour dans une minute environ.");
            load();
          }}
        />
      )}
      {toastText && (
        <div class="toast" role="status" onClick={() => setToastText("")}>
          {toastText}
        </div>
      )}
    </WorkspaceContext.Provider>
  );
}
