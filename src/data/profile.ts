import words from "./profile.json";

/**
 * Identity and contact details, shared by every page. The role, tagline and availability
 * come from profile.json, editable from the backoffice (Profil tab).
 */
export const profile = {
  name: "Sandes Savarimuthu",
  firstName: "Sandes",
  lastName: "Savarimuthu",
  role: words.fr.role,
  city: "Paris",
  email: "dulnakasandes16@gmail.com",
  /** The positioning sentence under the name, for clients and recruiters alike. */
  tagline: words.fr.tagline,
  availability: words.fr.availability,
  links: {
    github: "https://github.com/Landry-16",
    linkedin: "https://www.linkedin.com/in/sandes-savarimuthu/",
    pathTracer: "https://landry-16.github.io/path-tracer-web/",
    nacre: "https://nacre.sandess.dev",
    nacreQuote: "https://nacre.sandess.dev/contact/",
  },
};

/** The English words of the profile; the rest is shared. */
export const profileEn = {
  ...profile,
  role: words.en.role,
  tagline: words.en.tagline,
  availability: words.en.availability,
  links: { ...profile.links, nacre: "https://nacre.sandess.dev/en/", nacreQuote: "https://nacre.sandess.dev/en/contact/" },
};

/** The French CV, printed from src/data/cv.json (npm run cv): "Voir le CV en ligne" shows it, the download buttons serve it. */
export const cvFile = "/cv-sandes-savarimuthu.pdf";

/** The English CV, printed from the same file. */
export const cvFileEn = "/cv-sandes-savarimuthu-en.pdf";
