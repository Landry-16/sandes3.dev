/**
 * Background shown in the "Parcours" section and printed on the CV, in French and English.
 * Single source: src/data/cv.json, edited from the backoffice (/admin, CV tab) or by hand.
 * The PDFs are printed from it by `npm run cv` (scripts/build-cv.mjs), and again by the
 * "CV" GitHub workflow each time the file changes on main.
 */
import data from "./cv.json";

export interface CvEntry {
  period: string;
  title: string;
  place: string;
  summary: string;
  details?: string[];
}

export interface CvLang {
  role: string;
  goal: string;
  /** One paragraph; **bold** marks the words to stress. */
  summary: string;
  experience: CvEntry[];
  education: CvEntry[];
  associative: CvEntry[];
  skills: { label: string; value: string }[];
  interests: string;
}

/** A portfolio project chosen for the CV, with the short wording the CV uses. */
export interface CvProject {
  slug: string;
  title?: string;
  titleEn?: string;
  tag?: string;
  tagEn?: string;
  stack?: string[];
  line?: string;
  lineEn?: string;
}

export interface CvHackathon {
  title: string;
  titleEn?: string;
  result: string;
  resultEn?: string;
  date: string;
  dateEn?: string;
  line?: string;
  lineEn?: string;
  place?: string;
  organizers?: string;
  organizersEn?: string;
  /** Slug of the project page that tells the hackathon in full, if any. */
  project?: string;
}

export interface CvData {
  projects: CvProject[];
  hackathons: CvHackathon[];
  fr: CvLang;
  en: CvLang;
}

export const cvData = data as CvData;
export const cv = { fr: cvData.fr, en: cvData.en };
