# sandes3.dev

Portfolio de Sandes Savarimuthu, développeur logiciel et web, avec deux styles au choix.

## Styles (thèmes)

- **Sobre** : la version 3, décrite plus bas (pièce sombre, path tracer en direct).
- **Goth** : la version 4, d'après le Figma « sandes4 · Goth ». Titres en UnifrakturMaguntia, textes en Cormorant et EB Garamond, libellés en IBM Plex Mono. Les images du tableau Pinterest « Goth aesthetic » (dans `public/motifs/`, en niveaux de gris) servent seulement de motifs de fond ; les aperçus de projets restent leurs vraies captures.

Chaque page est construite une seule fois. Le style est l'attribut `data-theme` de `<html>`, posé avant l'affichage par un petit script dans `src/layouts/Base.astro` : le choix du visiteur (bouton Sobre / Goth dans l'en-tête et le menu, gardé dans `localStorage`), sinon le style par défaut. Le style par défaut est le champ `theme` de `src/data/profile.json`, modifiable dans le backoffice (onglet « Profil et style »).

Le style Sobre vit dans `src/styles/global.css` et les styles des composants. Le style Goth est entièrement dans `src/styles/goth.css`, sous `html[data-theme="goth"]`, plus quelques éléments marqués `goth-only` (motifs de l'accueil, catégorie des cartes). Pour ajouter un style : l'ajouter à `THEMES` dans `src/lib/themes.ts`, à `profileSchema`, aux libellés de `src/lib/i18n.ts`, puis écrire sa feuille.

Le site est une pièce sombre éclairée par le curseur. L'accueil est rendu en direct par un path tracer WebGL2 (porté depuis [path-tracer-web](https://github.com/Landry-16/path-tracer-web)) : la lampe suit la souris et l'image reconverge à chaque déplacement. Le reste de la page est éclairé de la même façon, les projets s'illuminent quand la lumière s'en approche.

## Stack

- [Astro](https://astro.build) 5, TypeScript strict, pages statiques ; le backoffice (`/admin`, Preact) et son API tournent sur Vercel.
- WebGL2 et GLSL pour le rendu de l'accueil, avec une image fixe de secours si le navigateur ne le permet pas.
- Polices auto-hébergées : Instrument Serif et Geologica.
- Hébergement sur Vercel.

## Démarrer

Node.js 22 recommandé.

```bash
npm install
npm run dev        # serveur de développement sur http://localhost:4321
npm run build      # vérification des types puis build pour Vercel (.vercel/output)
ADMIN_LOCAL=1 npm run dev   # backoffice local sur /admin (voir Backoffice)
```

## Gérer les projets

Chaque projet est un fichier Markdown dans `src/content/projects/`. L'en-tête décrit le projet, le corps du fichier devient sa page.

```yaml
---
title: Path tracer
summary: Une phrase qui présente le projet.
year: 2026
kind: École            # École, Personnel ou Freelance
team: Équipe Epitech
role: Ce que vous avez fait sur le projet   # optionnel : le rôle de Sandes, affiché sur la carte
stack: [C++17, CMake]
status: Terminé        # ou En cours
repo: https://github.com/...     # absent = dépôt privé, aperçu seulement
demo: https://...                # optionnel
cover: ../../assets/projects/mon-projet/cover.jpg   # optionnel
featured: true         # affiché sur l'accueil
order: 1               # ordre d'affichage, du plus petit au plus grand
visible: true          # false pour masquer le projet partout
---
```

- **Masquer un projet** : `visible: false`.
- **Le mettre en avant sur l'accueil** : `featured: true`. L'accueil montre six projets phares au plus, dans l'ordre de `order`. Un projet privé sans capture (`cover`) n'est pas mis en avant.
- **Carte de projet** : nom, rôle (`role`), technologies, statut, et « code source » si `repo` est renseigné, sinon « dépôt privé ».
- **Ajouter des images** : déposez-les dans `src/assets/projects/<projet>/` et référencez-les dans `cover` ou `gallery`. Elles sont optimisées au build.
- Sans `cover`, une couverture typographique est générée.

## Modèles de démonstration

La section « Modèles de démonstration » de l'accueil montre trois modèles, chacun avec un commerce fictif, et renvoie vers Nacre pour les demandes de site. Aucun site client n'y est affiché : un site client, un témoignage ou un logo ne s'ajoute qu'avec l'accord écrit du client, sous forme d'étude de cas.

Chaque modèle est un vrai site, généré par l'atelier de templates de P-Finder et hébergé ici sous `/templates/<template>/` (`public/templates/`, avec le bandeau « Maquette » et sans indexation). Le contenu fictif de chaque modèle est dans `demo-sites/<template>.json`, la liste dans `src/data/templates.ts`, et les trois modèles de l'accueil dans `homeTemplates`, dans le même fichier. Les noms, adresses et numéros des commerces fictifs ne doivent correspondre à aucun commerce réel.

Pour les reconstruire après une évolution des templates (l'atelier doit avoir ses dépendances installées) :

```bash
PFINDER_SITES_DIR=../PFinder/sites npm run demos   # public/templates/ et les captures src/assets/templates/
```

Après une reconstruction, vérifiez l'absence de tiret cadratin dans `public/templates/` : les templates en contenaient.

## Hackathons et expériences

Les hackathons (accueil et page `/hackathons`) et les expériences (accueil, trois dernières, et page `/experiences`) viennent de `src/data/cv.json`, modifiable depuis le backoffice (`/admin`, onglets Hackathons et Expériences). Un hackathon peut renvoyer vers sa page projet avec le champ `project` (nom du fichier, par exemple `eai-championship`) : sa couverture sert alors de visuel. Un projet né d'un hackathon prend le type `Hackathon`.

## CV

Le contenu du CV est dans `src/data/cv.json` : projets retenus (par leur slug), hackathons, expériences, formation, compétences, en français et en anglais. La même source alimente la section Parcours du site.

`npm run cv` imprime les deux PDF (`public/cv-sandes-savarimuthu.pdf` et `-en.pdf`) et leurs images pour la page `/cv` (`src/assets/cv/`), avec le gabarit partagé `scripts/cv/template.mjs`. Il faut Playwright (`npx playwright install chromium`) et pdftoppm (poppler) ; `CHROME_PATH` permet d'utiliser un autre Chrome. Le script échoue si un CV dépasse une page.

Sur GitHub, l'action `.github/workflows/cv.yml` relance l'impression à chaque modification du CV ou des projets sur `main`, puis commite les PDF.

## Backoffice

`/admin` permet de tout modifier depuis le navigateur : projets (ordre par glisser-déposer, mise en avant, visibilité, textes FR et EN, images), hackathons, expériences, CV (choix des projets, aperçu de la page imprimée) et textes de l'accueil. Les modifications restent dans le navigateur jusqu'à « Publier », qui crée un seul commit `[admin] …` sur `main` ; Vercel redéploie et l'action CV réimprime les PDF. L'historique permet d'annuler une publication (commit inverse).

Seules les routes `src/pages/api/admin/*` tournent sur des fonctions Vercel, toutes les pages restent statiques.

### Mise en route (une fois)

1. **Application OAuth GitHub** : GitHub, Settings, Developer settings, OAuth Apps, New OAuth App. Homepage `https://sandess.dev`, callback `https://sandess.dev/api/admin/callback`. Noter le Client ID et générer un Client secret.
2. **Jeton d'écriture** : GitHub, Settings, Developer settings, Fine-grained tokens. Dépôt `Landry-16/sandes3.dev` seulement, permission **Contents : Read and write** (rien d'autre).
3. **Variables Vercel** (Project, Settings, Environment Variables, en Production) :

| Variable | Valeur |
| --- | --- |
| `ADMIN_GITHUB_CLIENT_ID` | Client ID de l'application OAuth |
| `ADMIN_GITHUB_CLIENT_SECRET` | Client secret |
| `ADMIN_GITHUB_TOKEN` | jeton fine-grained |
| `ADMIN_SESSION_SECRET` | 32 caractères aléatoires ou plus (`openssl rand -base64 48`) |
| `ADMIN_GITHUB_ID` | facultatif, `180943498` par défaut (seul compte autorisé) |
| `ADMIN_REPO`, `ADMIN_BRANCH` | facultatifs, `Landry-16/sandes3.dev` et `main` par défaut |
| `ADMIN_ORIGIN` | facultatif, adresse publique du site (`https://sandess.dev` par défaut, via `SITE_URL`) |

La connexion passe par GitHub ; seul le compte dont l'identifiant numérique est `ADMIN_GITHUB_ID` obtient une session (cookie signé, 8 h). Le jeton d'écriture ne quitte jamais le serveur.

### En local

`ADMIN_LOCAL=1 npm run dev`, puis http://localhost:4321/admin : pas de connexion, « Publier » écrit directement dans les fichiers du dossier (à commiter soi-même).

Version anglaise sous `/en/` : textes de l'interface dans `src/lib/i18n.ts`, projets traduits dans `src/content/projects-en/` (même nom de fichier que le projet français), liens internes préfixés par `src/middleware.ts`.

## Structure

```text
src/
  components/      sections et cartes
  content/         projets en Markdown
  data/            profil, CV, modèles
  layouts/         gabarits de page
  admin/           interface du backoffice (Preact)
  lib/admin/       API du backoffice : session, GitHub, validation
  pages/           accueil, projets, CV, 404, admin, api/admin
  scripts/         rendu de l'accueil et éclairage au curseur
    tracer/        path tracer WebGL2 et shaders GLSL
demo-sites/        contenu fictif des modèles de sites
scripts/           modèles, génération du CV
```
