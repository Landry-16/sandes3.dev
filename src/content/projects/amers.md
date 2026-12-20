---
title: Amers
summary: "Un club de lecture où l'on lit un livre ensemble, un chapitre par jour, sans se spoiler : une PWA et une app iPhone native."
year: 2026
kind: Personnel
team: Solo
role: Conception et développement
stack: [React, TypeScript, Supabase, SwiftUI, Playwright]
status: En cours
repo: https://github.com/amers-hq/pwa
links:
  - label: App iPhone
    url: https://github.com/amers-hq/amers_ios
cover: ../../assets/projects/amers/cover.jpg
coverAlt: "Trois écrans de la PWA Amers : l'accueil du club, le chapitre du jour, et un amer révélé après la lecture"
gallery:
  - src: ../../assets/projects/amers/parcours.jpg
    alt: "Le rituel de lecture : la porte fermée du chapitre, le ressenti, puis le dépôt d'un amer"
order: 19
featured: true
---

On laisse des « amers » (une note, une citation, une prédiction, une photo) à l'endroit du livre où l'on s'est arrêté. Ceux des autres ne s'ouvrent qu'une fois qu'on a lu jusque-là.

Le premier cercle, **Misérables 365**, lit un chapitre des *Misérables* par jour pendant un an.

## Deux applications, un backend

- **La PWA** (React, Vite) s'installe et marche hors ligne, avec un mode démonstration qui tourne sans aucun service.
- **L'app iPhone** (SwiftUI) suit le même parcours, les mêmes règles et les maquettes Figma : plusieurs cercles, code ou lien d'invitation, connexion par code reçu par e-mail.
- Un backend Supabase partagé, qu'on peut lancer en local, avec les règles d'accès en base.

## Qualité

- Parcours lectrice, hôte et accueil testés de bout en bout avec Playwright, avec audits d'accessibilité axe.
- Données effacées de l'appareil à la déconnexion et à la suppression du compte.
