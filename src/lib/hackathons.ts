import { cvData, type CvHackathon } from "../data/cv";
import { getVisibleProjects, type Project } from "./projects";
import type { Lang } from "./i18n";

/** A hackathon in the page's language, with its project page when it has one. */
export interface Hackathon {
  title: string;
  result: string;
  date: string;
  place?: string;
  organizers?: string;
  line?: string;
  project?: Project;
}

const pick = (h: CvHackathon, lang: Lang, project?: Project): Hackathon => ({
  title: (lang === "en" && h.titleEn) || h.title,
  result: (lang === "en" && h.resultEn) || h.result,
  date: (lang === "en" && h.dateEn) || h.date,
  place: h.place,
  organizers: (lang === "en" && h.organizersEn) || h.organizers,
  line: (lang === "en" && h.lineEn) || h.line,
  project,
});

/** The hackathons of src/data/cv.json, in their order (edited from the backoffice). */
export async function getHackathons(lang: Lang): Promise<Hackathon[]> {
  const projects = await getVisibleProjects(lang);
  return (cvData.hackathons ?? []).map((h) => pick(h, lang, projects.find((p) => p.id === h.project)));
}
