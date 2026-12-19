---
title: Orbit
summary: "Une plateforme de workflows auto-hébergeable qui gère le cycle de vie d'un projet, du dépôt GitHub au post LinkedIn et à la fiche portfolio."
year: 2026
kind: Personnel
team: Duo
role: Moteur de workflows, interface et application desktop
stack: [TypeScript, Next.js, Electron, PostgreSQL, PGlite, Ollama]
repo: https://github.com/Landry-16/Orbit
demo: https://orbit.sandess.dev
demoLabel: Version de test
cover: ../../assets/projects/orbit/cover.jpg
coverAlt: "Le tableau de bord d'Orbit : les projets en orbite selon leur étape"
gallery:
  - src: ../../assets/projects/orbit/workflows.jpg
    alt: "La page Workflows d'Orbit avec le workflow Clôture vérifiée et ses étapes"
order: 21
---

Le parcours principal : je crée un projet, Orbit crée le dépôt GitHub. À la fin, je dépose mes preuves (captures, vidéo, lien), Orbit rédige un brouillon de post LinkedIn avec une IA locale, je valide, puis il écrit la fiche portfolio et propose une entrée de CV.

## Le moteur

- Un déclencheur (projet créé, échéance proche, activité GitHub, horaire) lance une suite d'actions. Les actions et les déclencheurs sont des extensions, avec un SDK documenté.
- Éditeur en formulaire ou en canevas glisser-déposer, import et export YAML, simulation sans effet réel, étapes parallèles, conditions, relances et reprise après échec.
- Connecteurs GitHub, Ollama, Obsidian, MCP et calendriers `.ics`.

## Les règles

- Rien ne sort sans validation humaine, et l'IA ne produit que des brouillons.
- Les données restent chez soi : IA locale, secrets chiffrés.
- Une application Electron avec base PostgreSQL intégrée (PGlite), et ses installeurs macOS, Windows et Linux.
