/** Everything stored in src/data/cv.json: experiences, hackathons, the CV itself, and the profile. */
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { CvEntry, CvHackathon, CvLang, CvProject } from "../data/cv";
// Shared with scripts/build-cv.mjs, so the preview is the printed page.
import { renderCv } from "../../scripts/cv/template.mjs";
import { useWorkspace } from "./model";
import { ConfirmButton, Field, Grip, SortableList, Switch, move } from "./ui";

type Paired = "experience" | "education" | "associative";

const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

function Card({ title, meta, children, open, onToggle }: { title: string; meta?: string; children: preact.ComponentChildren; open: boolean; onToggle: () => void }) {
  return (
    <div class={`card${open ? " open" : ""}`}>
      <div class="card-head" onClick={onToggle}>
        <Grip />
        <span class="row-text">
          <span class="row-title">{title || "Sans titre"}</span>
          {meta && <span class="row-meta">{meta}</span>}
        </span>
        <span class="chevron" aria-hidden="true">
          {open ? "⌃" : "⌄"}
        </span>
      </div>
      {open && <div class="card-body">{children}</div>}
    </div>
  );
}

/** A list stored twice in cv.json, once per language, kept in step. */
function PairedList({ section, addLabel, empty }: { section: Paired; addLabel: string; empty: CvEntry }) {
  const ws = useWorkspace();
  const cv = ws.cv();
  const [open, setOpen] = useState<number | null>(null);
  const frList = cv.fr[section];
  const enList = cv.en[section];
  const save = (fr: CvEntry[], en: CvEntry[]) => ws.setCv({ ...cv, fr: { ...cv.fr, [section]: fr }, en: { ...cv.en, [section]: en } });
  const edit = (lang: "fr" | "en", i: number, values: Partial<CvEntry>) => {
    const fr = frList.slice();
    const en = enList.slice();
    const list = lang === "fr" ? fr : en;
    list[i] = { ...(list[i] ?? empty), ...values };
    save(fr, en);
  };
  const entryFields = (lang: "fr" | "en", i: number) => {
    const e = (lang === "fr" ? frList : enList)[i] ?? empty;
    const L = lang === "fr";
    return (
      <div class="col">
        <p class="lang">{L ? "Français" : "English"}</p>
        <Field label={L ? "Intitulé" : "Title"} value={e.title} onInput={(v) => edit(lang, i, { title: v })} />
        <Field label={L ? "Lieu" : "Place"} value={e.place} onInput={(v) => edit(lang, i, { place: v })} />
        <Field label={L ? "Période" : "Period"} value={e.period} onInput={(v) => edit(lang, i, { period: v })} />
        <Field label={L ? "Résumé" : "Summary"} value={e.summary} area rows={3} onInput={(v) => edit(lang, i, { summary: v })} />
        {section === "experience" && (
          <Field
            label={L ? "Points (un par ligne)" : "Bullet points (one per line)"}
            value={(e.details ?? []).join("\n")}
            area
            rows={3}
            onInput={(v) => edit(lang, i, { details: lines(v).length ? lines(v) : undefined })}
          />
        )}
      </div>
    );
  };
  return (
    <div class="stack">
      <SortableList
        class="rows"
        onSort={(from, to) => {
          save(move(frList, from, to), move(enList, from, to));
          setOpen(null);
        }}
      >
        {frList.map((e, i) => (
          <div key={`${section}-${i}-${e.title}`}>
            <Card title={`${e.title}${e.place ? ` · ${e.place}` : ""}`} meta={e.period} open={open === i} onToggle={() => setOpen(open === i ? null : i)}>
              <div class="two">
                {entryFields("fr", i)}
                {entryFields("en", i)}
              </div>
              <ConfirmButton
                label="Supprimer"
                confirm="Clique encore pour supprimer"
                onConfirm={() => {
                  save(
                    frList.filter((_, j) => j !== i),
                    enList.filter((_, j) => j !== i),
                  );
                  setOpen(null);
                }}
              />
            </Card>
          </div>
        ))}
      </SortableList>
      <button
        class="btn"
        onClick={() => {
          save([...frList, { ...empty }], [...enList, { ...empty }]);
          setOpen(frList.length);
        }}
      >
        {addLabel}
      </button>
    </div>
  );
}

export function ExperiencesTab() {
  return (
    <section class="tab">
      <p class="hint">Les expériences s'affichent sur le site (accueil et page Expériences) et sur le CV, dans cet ordre. Glisse pour réordonner, clique pour modifier.</p>
      <PairedList section="experience" addLabel="+ Ajouter une expérience" empty={{ period: "", title: "", place: "", summary: "" }} />
    </section>
  );
}

export function HackathonsTab() {
  const ws = useWorkspace();
  const cv = ws.cv();
  const list = cv.hackathons ?? [];
  const [open, setOpen] = useState<number | null>(null);
  const save = (hackathons: CvHackathon[]) => ws.setCv({ ...cv, hackathons });
  const edit = (i: number, values: Partial<CvHackathon>) => save(list.map((h, j) => (j === i ? { ...h, ...values } : h)));
  return (
    <section class="tab">
      <p class="hint">Les hackathons apparaissent sur le site (accueil et page Hackathons) et sur le CV, dans cet ordre. Un hackathon présenté comme projet (avec sa page) s'ajoute aussi dans l'onglet Projets.</p>
      <div class="stack">
        <SortableList class="rows" onSort={(from, to) => save(move(list, from, to))}>
          {list.map((h, i) => (
            <div key={`h-${i}-${h.title}`}>
              <Card title={h.title} meta={`${h.result} · ${h.date}`} open={open === i} onToggle={() => setOpen(open === i ? null : i)}>
                <div class="two">
                  <div class="col">
                    <p class="lang">Français</p>
                    <Field label="Nom" value={h.title} onInput={(v) => edit(i, { title: v })} />
                    <Field label="Résultat" value={h.result} onInput={(v) => edit(i, { result: v })} placeholder="Finaliste, Lauréat…" />
                    <Field label="Date" value={h.date} onInput={(v) => edit(i, { date: v })} placeholder="Nov. 2026" />
                    <Field label="Une phrase" value={h.line} area rows={2} onInput={(v) => edit(i, { line: v || undefined })} />
                    <Field label="Lieu" value={h.place} onInput={(v) => edit(i, { place: v || undefined })} placeholder="Paris" />
                    <Field label="Organisateurs" value={h.organizers} onInput={(v) => edit(i, { organizers: v || undefined })} />
                    <Field label="Page projet (nom du fichier, optionnel)" value={h.project} onInput={(v) => edit(i, { project: v || undefined })} placeholder="eai-championship" />
                  </div>
                  <div class="col">
                    <p class="lang">English</p>
                    <Field label="Name" value={h.titleEn} onInput={(v) => edit(i, { titleEn: v || undefined })} />
                    <Field label="Result" value={h.resultEn} onInput={(v) => edit(i, { resultEn: v || undefined })} />
                    <Field label="Date" value={h.dateEn} onInput={(v) => edit(i, { dateEn: v || undefined })} />
                    <Field label="One sentence" value={h.lineEn} area rows={2} onInput={(v) => edit(i, { lineEn: v || undefined })} />
                    <Field label="Organizers" value={h.organizersEn} onInput={(v) => edit(i, { organizersEn: v || undefined })} />
                  </div>
                </div>
                <ConfirmButton
                  label="Supprimer"
                  confirm="Clique encore pour supprimer"
                  onConfirm={() => {
                    save(list.filter((_, j) => j !== i));
                    setOpen(null);
                  }}
                />
              </Card>
            </div>
          ))}
        </SortableList>
        <button
          class="btn"
          onClick={() => {
            save([...list, { title: "", result: "Finaliste", resultEn: "Finalist", date: "" }]);
            setOpen(list.length);
          }}
        >
          + Ajouter un hackathon
        </button>
      </div>
    </section>
  );
}

export function CvTab() {
  const ws = useWorkspace();
  const cv = ws.cv();
  const projects = ws.projects();
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const selected = (cv.projects ?? []).filter((p) => bySlug.has(p.slug));
  const others = projects.filter((p) => !selected.some((s) => s.slug === p.slug));
  const [open, setOpen] = useState<string | null>(null);
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const [overflow, setOverflow] = useState(false);

  const saveProjects = (list: CvProject[]) => ws.setCv({ ...cv, projects: list });
  const editProject = (slug: string, values: Partial<CvProject>) => saveProjects(selected.map((p) => (p.slug === slug ? { ...p, ...values } : p)));
  const add = (slug: string) => {
    const p = bySlug.get(slug)!;
    saveProjects([...selected, { slug, title: p.data.title, titleEn: p.en?.data.title, stack: (p.data.stack ?? []).slice(0, 3), line: p.data.summary, lineEn: p.en?.data.summary }]);
  };
  const editLang = (l: "fr" | "en", values: Partial<CvLang>) => ws.setCv({ ...cv, [l]: { ...cv[l], ...values } });

  const meta = useMemo(
    () =>
      Object.fromEntries(projects.map((p) => [p.slug, { title: p.data.title, stack: p.data.stack ?? [], summary: p.data.summary, summaryEn: p.en?.data.summary, status: p.data.status }])),
    [ws.draft, ws.snapshot],
  );
  const html = useMemo(() => renderCv(cv, lang, { projects: meta, photo: ws.photoUrl() }), [ws.draft, ws.snapshot, lang]);

  return (
    <section class="tab">
      <div class="cv-cols">
        <div class="cv-main">
          <div class="block-head">
            <h3>Projets sur le CV</h3>
            <span class="spacer" />
            <span class="muted-text">{selected.length} sur le CV</span>
          </div>
          <p class="hint">
            Active « Sur le CV » pour un projet du portfolio, puis glisse pour l'ordre. Ouvre une ligne pour écrire le titre court, les technos et la phrase du CV (vides = ceux du portfolio).
          </p>
          <SortableList class="rows" onSort={(from, to) => saveProjects(move(selected, from, to))}>
            {selected.map((s) => {
              const p = bySlug.get(s.slug)!;
              return (
                <div key={s.slug} class={`card${open === s.slug ? " open" : ""}`}>
                  <div class="card-head" onClick={() => setOpen(open === s.slug ? null : s.slug)}>
                    <Grip />
                    <span class="thumb small">{ws.imageUrl(p.data.cover) && <img src={ws.imageUrl(p.data.cover)} alt="" />}</span>
                    <span class="row-text">
                      <span class="row-title">{s.title || p.data.title}</span>
                      <span class="row-meta">{(s.stack?.length ? s.stack : (p.data.stack ?? []).slice(0, 3)).join(" · ")}</span>
                    </span>
                    <Switch on label="Sur le CV" onChange={() => saveProjects(selected.filter((x) => x.slug !== s.slug))} />
                  </div>
                  {open === s.slug && (
                    <div class="card-body two">
                      <div class="col">
                        <p class="lang">Français</p>
                        <Field label="Titre sur le CV" value={s.title} placeholder={p.data.title} onInput={(v) => editProject(s.slug, { title: v || undefined })} />
                        <Field label="Étiquette (à droite)" value={s.tag} placeholder="Site, 3D, En cours…" onInput={(v) => editProject(s.slug, { tag: v || undefined })} />
                        <Field label="Phrase" value={s.line} area rows={2} placeholder={p.data.summary} onInput={(v) => editProject(s.slug, { line: v || undefined })} />
                        <Field
                          label="Technos (séparées par des virgules)"
                          value={(s.stack ?? []).join(", ")}
                          placeholder={(p.data.stack ?? []).slice(0, 3).join(", ")}
                          onInput={(v) => editProject(s.slug, { stack: v.split(",").map((x) => x.trim()).filter(Boolean) })}
                        />
                      </div>
                      <div class="col">
                        <p class="lang">English</p>
                        <Field label="Title on the CV" value={s.titleEn} placeholder={p.en?.data.title ?? p.data.title} onInput={(v) => editProject(s.slug, { titleEn: v || undefined })} />
                        <Field label="Label" value={s.tagEn} placeholder="Website, 3D, In progress…" onInput={(v) => editProject(s.slug, { tagEn: v || undefined })} />
                        <Field label="Sentence" value={s.lineEn} area rows={2} placeholder={p.en?.data.summary} onInput={(v) => editProject(s.slug, { lineEn: v || undefined })} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </SortableList>
          <p class="field-label spaced">Autres projets du portfolio</p>
          <div class="rows">
            {others.map((p) => (
              <div class="row ghost" key={p.slug}>
                <span class="thumb small">{ws.imageUrl(p.data.cover) && <img src={ws.imageUrl(p.data.cover)} alt="" loading="lazy" />}</span>
                <span class="row-text">
                  <span class="row-title">{p.data.title}</span>
                  <span class="row-meta">{[p.data.year, p.data.kind, (p.data.stack ?? []).slice(0, 3).join(", ")].join(" · ")}</span>
                </span>
                <Switch on={false} label="Ajouter au CV" onChange={() => add(p.slug)} />
              </div>
            ))}
          </div>

          <div class="block-head">
            <h3>En-tête et résumé</h3>
          </div>
          <div class="two">
            {(["fr", "en"] as const).map((l) => (
              <div class="col">
                <p class="lang">{l === "fr" ? "Français" : "English"}</p>
                <Field label={l === "fr" ? "Titre (en capitales)" : "Title"} value={cv[l].role} onInput={(v) => editLang(l, { role: v })} />
                <Field label={l === "fr" ? "Objectif" : "Goal"} value={cv[l].goal} onInput={(v) => editLang(l, { goal: v })} />
                <Field label={l === "fr" ? "Résumé (**gras**)" : "Summary (**bold**)"} value={cv[l].summary} area rows={5} onInput={(v) => editLang(l, { summary: v })} />
                <Field label={l === "fr" ? "Centres d'intérêt (site)" : "Interests (site)"} value={cv[l].interests} onInput={(v) => editLang(l, { interests: v })} />
              </div>
            ))}
          </div>

          <div class="block-head">
            <h3>Formation</h3>
          </div>
          <PairedList section="education" addLabel="+ Ajouter une formation" empty={{ period: "", title: "", place: "", summary: "" }} />
          <div class="block-head">
            <h3>Engagements</h3>
          </div>
          <PairedList section="associative" addLabel="+ Ajouter un engagement" empty={{ period: "", title: "", place: "", summary: "" }} />
          <div class="block-head">
            <h3>Compétences</h3>
          </div>
          <Skills />
          <p class="hint">Les expériences et les hackathons se modifient dans leurs onglets.</p>
        </div>

        <aside class="cv-side">
          <div class="block-head">
            <h3>Aperçu</h3>
            <span class="spacer" />
            <div class="chips">
              {(["fr", "en"] as const).map((l) => (
                <button class={`chip${lang === l ? " on" : ""}`} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          {overflow && <p class="banner danger">Le CV dépasse une page : raccourcis une phrase ou retire un projet. La publication réimprimera le PDF seulement s'il tient sur une page.</p>}
          <Preview html={html} onOverflow={setOverflow} />
          <p class="hint">À la publication, GitHub réimprime les deux PDF à partir de ces données (environ 2 minutes).</p>
        </aside>
      </div>
    </section>
  );
}

function Skills() {
  const ws = useWorkspace();
  const cv = ws.cv();
  const fr = cv.fr.skills;
  const en = cv.en.skills;
  const save = (f: typeof fr, e: typeof en) => ws.setCv({ ...cv, fr: { ...cv.fr, skills: f }, en: { ...cv.en, skills: e } });
  return (
    <div class="stack">
      <SortableList class="rows" onSort={(a, b) => save(move(fr, a, b), move(en, a, b))}>
        {fr.map((s, i) => (
          <div class="skill" key={`skill-${i}-${s.label}`}>
            <Grip />
            <input value={s.label} placeholder="Catégorie" onInput={(e) => save(fr.map((x, j) => (j === i ? { ...x, label: e.currentTarget.value } : x)), en)} />
            <input class="wide" value={s.value} placeholder="Valeurs" onInput={(e) => save(fr.map((x, j) => (j === i ? { ...x, value: e.currentTarget.value } : x)), en)} />
            <input value={en[i]?.label ?? ""} placeholder="Category" onInput={(e) => save(fr, en.map((x, j) => (j === i ? { ...x, label: e.currentTarget.value } : x)))} />
            <input class="wide" value={en[i]?.value ?? ""} placeholder="Values" onInput={(e) => save(fr, en.map((x, j) => (j === i ? { ...x, value: e.currentTarget.value } : x)))} />
            <ConfirmButton label="×" confirm="Sûr ?" onConfirm={() => save(fr.filter((_, j) => j !== i), en.filter((_, j) => j !== i))} />
          </div>
        ))}
      </SortableList>
      <button class="btn" onClick={() => save([...fr, { label: "", value: "" }], [...en, { label: "", value: "" }])}>
        + Ajouter une ligne
      </button>
    </div>
  );
}

/** The CV page at A4 size (794 × 1123 px), scaled down to fit. */
function Preview({ html, onOverflow }: { html: string; onOverflow: (over: boolean) => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const check = () => {
      const doc = el.contentDocument;
      if (!doc) return;
      const measure = () => onOverflow(doc.documentElement.scrollHeight > 1123 + 2);
      doc.fonts?.ready.then(measure);
      measure();
    };
    el.addEventListener("load", check);
    return () => el.removeEventListener("load", check);
  }, []);
  return (
    <div class="sheet-wrap">
      <iframe ref={frame} class="sheet" title="Aperçu du CV" srcdoc={html} sandbox="allow-same-origin" />
    </div>
  );
}

export function ProfileTab() {
  const ws = useWorkspace();
  const profile = ws.profile();
  const edit = (l: "fr" | "en", key: string, value: string) => ws.setProfile({ ...profile, [l]: { ...profile[l], [key]: value } });
  const themes = [
    ["sobre", "Sobre", "La version 3 : noir, lumière qui suit la souris, rendu 3D en direct."],
    ["goth", "Goth", "La version 4 : gothique, titres en blackletter, images du tableau en motifs."],
  ] as const;
  const theme = profile.theme === "sobre" ? "sobre" : "goth";
  return (
    <section class="tab">
      <div class="field">
        <span class="field-label">Style par défaut</span>
        <p class="hint">Le style que voit un visiteur qui n'a pas encore choisi. Chacun peut ensuite changer de style depuis le menu du site, et son choix est gardé dans son navigateur.</p>
        <div class="chips">
          {themes.map(([id, label, detail]) => (
            <button type="button" class={`chip${id === theme ? " on" : ""}`} aria-pressed={id === theme} title={detail} onClick={() => ws.setProfile({ ...profile, theme: id })}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <p class="hint">Le texte de présentation de l'accueil. Les liens et l'adresse e-mail restent dans le code (src/data/profile.ts).</p>
      <div class="two narrow">
        {(["fr", "en"] as const).map((l) => (
          <div class="col">
            <p class="lang">{l === "fr" ? "Français" : "English"}</p>
            <Field label={l === "fr" ? "Métier" : "Role"} value={profile[l]?.role} onInput={(v) => edit(l, "role", v)} />
            <Field label={l === "fr" ? "Accroche" : "Tagline"} value={profile[l]?.tagline} area rows={3} onInput={(v) => edit(l, "tagline", v)} />
            <Field label={l === "fr" ? "Disponibilité" : "Availability"} value={profile[l]?.availability} area rows={3} onInput={(v) => edit(l, "availability", v)} />
          </div>
        ))}
      </div>
    </section>
  );
}
