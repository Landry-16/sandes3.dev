---
title: better-workflow
summary: "Un cockpit pour piloter des agents IA en équipe de hackathon : brief versionné, tableau de tâches, un fil et un agent par tâche."
year: 2026
kind: Personnel
team: Solo
role: Conception et développement
stack: [TypeScript, React, Vite, Node.js, GitHub API]
status: En cours
repo: https://github.com/better-realityy/better-workflow
links:
  - label: Kit de hackathon
    url: https://github.com/better-realityy/hackaton_workflow_setup
cover: ../../assets/projects/better-workflow/cover.jpg
coverAlt: "Le tableau kanban de better-workflow : tâches à faire, en cours, à revoir et terminées, avec leur responsable"
gallery:
  - src: ../../assets/projects/better-workflow/cockpit.jpg
    alt: "Le cockpit d'un projet : premiers pas, brief publié et chat principal"
  - src: ../../assets/projects/better-workflow/fil.jpg
    alt: "Le fil d'une tâche, où l'équipe échange avec son responsable"
order: 22
---

Né après le championnat européen d'IA de Paris. Le lead publie le brief et les décisions, chaque tâche a son fil et son agent, et le projet continue quand le lead change ou qu'un agent atteint sa limite.

## Ce qu'il fait

- Un chat principal pour le lead, un brief versionné et un tableau kanban synchronisé avec les issues et le GitHub Project du dépôt.
- La création réelle des dépôts GitHub et le découpage du brief en tâches en un clic.
- Un exécuteur local sur macOS et Ubuntu qui lance Claude Code ou Codex au choix pour chaque tâche, coordonnés par un agent principal.

## Détails

- Le serveur n'appelle aucun fournisseur d'IA : les agents tournent sur le poste de chacun.
- Construit par lots, depuis un cahier des charges et une maquette Figma validée.
- Il reprend l'ancien kit de hackathon (règles pour les agents, tableau de messages, checklists, protocole d'expérimentation) dans une application.
