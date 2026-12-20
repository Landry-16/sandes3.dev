/**
 * The CV as one HTML page, in French or English, from src/data/cv.json and the portfolio
 * projects. Shared by scripts/build-cv.mjs (printed to PDF) and the backoffice (live preview),
 * so it stays plain JavaScript with no imports.
 */

const LABELS = {
  fr: { experience: "EXPÉRIENCE", projects: "PROJETS", education: "FORMATION", hackathons: "HACKATHONS", skills: "COMPÉTENCES", associative: "ENGAGEMENTS" },
  en: { experience: "EXPERIENCE", projects: "PROJECTS", education: "EDUCATION", hackathons: "HACKATHONS", skills: "SKILLS", associative: "INVOLVEMENT" },
};

const CONTACT = ["Paris", "dulnakasandes16@gmail.com", "linkedin.com/in/sandes-savarimuthu", "github.com/Landry-16", "sandess.dev"];

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Escapes, then turns **words** into <strong>words</strong>. */
const rich = (value) => esc(value).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

const pick = (lang, fr, en) => (lang === "en" && en ? en : fr);

const CSS = `
      @page {
        size: A4;
        margin: 0;
      }
      :root {
        --red: #c1121f;
        --red-light: #f0525c;
        --ink: #111;
        --mute: #6b6b6b;
      }
      * {
        box-sizing: border-box;
      }
      html,
      body {
        margin: 0;
        width: 210mm;
        height: 297mm;
        font-family: Inter, sans-serif;
        /* Matches the width of the CV first printed from Google Fonts. */
        font-variation-settings: "opsz" 30;
        font-size: 8.6pt;
        line-height: 1.36;
        color: var(--ink);
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      p,
      ul,
      h1,
      h2,
      h3 {
        margin: 0;
      }
      .top {
        position: relative;
        background: #0e0e0e;
        color: #fff;
        padding: 6.5mm 12mm 5.5mm;
        border-bottom: 1.3mm solid var(--red);
      }
      h1 {
        font-size: 27pt;
        font-weight: 800;
        letter-spacing: -0.03em;
        line-height: 1.1;
      }
      .role {
        margin-top: 2.6mm;
        color: var(--red-light);
        font-weight: 700;
        font-size: 10pt;
        letter-spacing: 0.14em;
      }
      .goal {
        margin-top: 0.8mm;
        font-size: 8.8pt;
      }
      .contact {
        margin-top: 4mm;
        font-size: 8.2pt;
        color: #ddd;
        max-width: 150mm;
      }
      .contact span {
        white-space: nowrap;
      }
      .contact span + span::before {
        content: "·";
        margin: 0 2.8mm;
        color: var(--red-light);
      }
      .photo {
        position: absolute;
        top: 10mm;
        right: 12mm;
        width: 26mm;
        height: 26mm;
        object-fit: cover;
        object-position: 50% 20%;
        border: 0.6mm solid var(--red);
      }
      .summary {
        padding: 5mm 12mm 0;
        font-size: 8.8pt;
        line-height: 1.45;
      }
      .columns {
        display: grid;
        grid-template-columns: 110mm 1fr;
        gap: 8mm;
        padding: 6mm 12mm 0;
      }
      h2 {
        color: var(--red);
        font-size: 8pt;
        font-weight: 700;
        letter-spacing: 0.22em;
        padding-bottom: 1.6mm;
        border-bottom: 0.35mm solid var(--ink);
        margin-bottom: 3.2mm;
      }
      section + section {
        margin-top: 4.4mm;
      }
      .entry + .entry {
        margin-top: 2.3mm;
      }
      .line {
        display: flex;
        justify-content: space-between;
        gap: 4mm;
        align-items: baseline;
      }
      h3 {
        font-size: 9.2pt;
        font-weight: 700;
      }
      h3 span {
        font-weight: 400;
        color: var(--mute);
      }
      .when {
        flex: none;
        color: var(--mute);
        font-size: 8pt;
      }
      ul {
        margin-top: 1mm;
        padding-left: 4mm;
      }
      li {
        margin-top: 0.5mm;
        padding-left: 1mm;
      }
      li::marker {
        content: "•";
        color: var(--red);
      }
      .stack {
        margin-top: 0.6mm;
        color: var(--red);
        font-weight: 600;
        font-size: 8pt;
      }
      .entry > p {
        margin-top: 0.6mm;
      }
      .side .sub {
        color: var(--mute);
        font-size: 8pt;
        margin-top: 0.4mm;
      }
      .skills dt {
        font-weight: 700;
        font-size: 8.8pt;
      }
      .skills dd {
        margin: 0 0 2mm;
      }
      .skills {
        margin: 0;
      }
      .result {
        color: var(--red);
        font-weight: 700;
      }
      .sub-inline {
        color: var(--mute);
        font-size: 8pt;
      }
`;

/**
 * @param {object} data the content of src/data/cv.json
 * @param {"fr" | "en"} lang
 * @param {object} options
 * @param {Record<string, { title: string, stack: string[], summary: string, summaryEn?: string, status?: string }>} options.projects
 *   portfolio projects by slug, used when a CV entry leaves a field empty
 * @param {string} options.photo URL or relative path of the photo
 * @param {string} [options.fontFaces] @font-face rules for Inter; without them the page loads Inter from Google Fonts
 * @returns {string} a complete HTML document, one A4 page
 */
export function renderCv(data, lang, { projects = {}, photo = "photo.jpg", fontFaces = "" } = {}) {
  const t = data[lang];
  const L = LABELS[lang];

  const entry = (e) => `
          <div class="entry">
            <div class="line"><h3>${esc(e.title)} <span>· ${esc(e.place)}</span></h3><span class="when">${esc(e.period)}</span></div>
            <ul>${[e.summary, ...(e.details ?? [])].filter(Boolean).map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
          </div>`;

  const project = (p) => {
    const meta = projects[p.slug] ?? {};
    const title = pick(lang, p.title, p.titleEn) || meta.title || p.slug;
    const stack = p.stack?.length ? p.stack : (meta.stack ?? []).slice(0, 3);
    const line = pick(lang, p.line, p.lineEn) || pick(lang, meta.summary, meta.summaryEn) || "";
    const tag = pick(lang, p.tag, p.tagEn) || "";
    return `
          <div class="entry">
            <div class="line"><h3>${esc(title)}</h3><span class="when">${esc(tag)}</span></div>
            ${stack.length ? `<p class="stack">${stack.map(esc).join(" · ")}</p>` : ""}
            ${line ? `<p>${esc(line)}</p>` : ""}
          </div>`;
  };

  const hackathon = (h) => `
          <div class="entry">
            <h3>${esc(pick(lang, h.title, h.titleEn))}</h3>
            <p class="sub"><strong class="result">${esc(pick(lang, h.result, h.resultEn))}</strong> · ${esc(pick(lang, h.date, h.dateEn))}</p>
            ${pick(lang, h.line, h.lineEn) ? `<p>${esc(pick(lang, h.line, h.lineEn))}</p>` : ""}
          </div>`;

  const education = (e) => `
          <div class="entry">
            <h3>${esc(e.place)}</h3>
            <p class="sub">${esc(e.title)} · ${esc(e.period)}</p>
            <p style="margin-top: 1.2mm">${esc(e.summary)}</p>
          </div>`;

  const associative = (e) => `
          <div class="entry">
            <h3>${esc(e.title)}, ${esc(e.place)}</h3>
            <p>${esc(e.summary)} <span class="sub-inline">${esc(e.period)}</span></p>
          </div>`;

  const section = (label, body) => (body.trim() ? `<section><h2>${label}</h2>${body}</section>` : "");

  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <title>CV Sandes Savarimuthu</title>
    ${
      fontFaces
        ? `<style>${fontFaces}</style>`
        : `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400;14..32,500;14..32,600;14..32,700;14..32,800&display=block" />`
    }
    <style>${CSS}</style>
  </head>
  <body>
    <header class="top">
      <h1>Sandes Savarimuthu</h1>
      <p class="role">${esc(t.role)}</p>
      <p class="goal">${esc(t.goal)}</p>
      <p class="contact">${CONTACT.map((c) => `<span>${esc(c)}</span>`).join(" ")}</p>
      ${photo ? `<img class="photo" src="${esc(photo)}" alt="" />` : ""}
    </header>

    <p class="summary">${rich(t.summary)}</p>

    <div class="columns">
      <div class="main">
        ${section(L.experience, t.experience.map(entry).join(""))}
        ${section(L.projects, (data.projects ?? []).map(project).join(""))}
      </div>
      <aside class="side">
        ${section(L.education, t.education.map(education).join(""))}
        ${section(L.hackathons, (data.hackathons ?? []).map(hackathon).join(""))}
        ${section(
          L.skills,
          t.skills.length ? `<dl class="skills">${t.skills.map((s) => `<dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd>`).join("")}</dl>` : "",
        )}
        ${section(L.associative, t.associative.map(associative).join(""))}
      </aside>
    </div>
  </body>
</html>
`;
}
