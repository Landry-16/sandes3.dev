/**
 * Prints the French and English CVs from src/data/cv.json: public/cv-sandes-savarimuthu.pdf,
 * public/cv-sandes-savarimuthu-en.pdf and their preview images for /cv and /en/cv.
 * Usage: npm run cv. Requires Playwright's Chromium (npx playwright install chromium, or
 * CHROME_PATH pointing to a Chrome binary) and pdfinfo / pdftoppm from poppler-utils.
 * Fails if a CV runs over one page. The "CV" GitHub workflow runs it on every change.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { parse } from "yaml";
import { renderCv } from "./cv/template.mjs";

const data = JSON.parse(readFileSync("src/data/cv.json", "utf8"));

/** Front matter of every project, French and English, for the CV entries that leave a field empty. */
const frontMatter = (file) => parse(readFileSync(file, "utf8").split(/^---$/m)[1] ?? "") ?? {};
const projects = {};
for (const name of readdirSync("src/content/projects").filter((f) => f.endsWith(".md"))) {
  const slug = name.replace(/\.md$/, "");
  const fr = frontMatter(`src/content/projects/${name}`);
  let en = {};
  try {
    en = frontMatter(`src/content/projects-en/${name}`);
  } catch {}
  projects[slug] = { title: fr.title, stack: fr.stack ?? [], summary: fr.summary, summaryEn: en.summary, status: fr.status };
}
for (const p of data.projects) if (!projects[p.slug]) throw new Error(`CV : le projet « ${p.slug} » n'existe pas dans src/content/projects.`);

/** Inter from the npm package, so printing needs no network. */
const fontDir = pathToFileURL("node_modules/@fontsource-variable/inter/files/").href;
const fontFaces = [
  ["latin-ext", "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF"],
  ["latin", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"],
]
  .map(
    ([subset, range]) =>
      `@font-face{font-family:Inter;font-style:normal;font-display:block;font-weight:100 900;src:url(${fontDir}inter-${subset}-opsz-normal.woff2) format("woff2");unicode-range:${range}}`,
  )
  .join("");

const targets = [
  { lang: "fr", pdf: "public/cv-sandes-savarimuthu.pdf", image: "src/assets/cv/page-1" },
  { lang: "en", pdf: "public/cv-sandes-savarimuthu-en.pdf", image: "src/assets/cv/page-en" },
];

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
for (const { lang, pdf, image } of targets) {
  const html = `scripts/cv/.cv-${lang}.html`;
  writeFileSync(html, renderCv(data, lang, { projects, photo: "photo.jpg", fontFaces }));
  await page.goto(pathToFileURL(html).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: pdf, format: "A4", printBackground: true, preferCSSPageSize: true });
  rmSync(html);
  const pages = Number(/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [pdf], { encoding: "utf8" }))?.[1]);
  if (pages !== 1) throw new Error(`Le CV ${lang} tient sur ${pages} pages au lieu d'une : raccourcissez-le dans src/data/cv.json.`);
  execFileSync("pdftoppm", ["-r", "220", "-png", "-singlefile", pdf, image]);
  console.log(`CV ${lang} : ${pdf} et ${image}.png`);
}
await browser.close();
