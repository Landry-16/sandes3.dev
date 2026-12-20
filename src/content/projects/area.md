---
title: AREA
summary: "Une plateforme d'automatisation « Action → REAction » : quand un événement arrive chez un service, AREA déclenche une réponse chez un autre."
year: 2026
kind: École
team: Équipe de 4
role: Application Android (Kotlin, Jetpack Compose)
stack: [Kotlin, Jetpack Compose, Spring Boot, PostgreSQL, Docker]
status: En cours
repo: https://github.com/NathanBilliouw/Area-epitech
cover: ../../assets/projects/area/cover.jpg
coverAlt: "Trois écrans de l'app Android AREA : la liste des workflows en clair et en sombre, et le détail d'un workflow avec sa condition"
gallery:
  - src: ../../assets/projects/area/run.jpg
    alt: "Le détail d'une exécution échouée : Discord a refusé le message, la réaction suivante reste en attente"
order: 15
featured: true
---

AREA relie des services entre eux, à la manière d'IFTTT ou Zapier : une issue GitHub ouverte (l'Action) peut envoyer un message Discord (la REAction). Un workflow est un graphe versionné, exécuté nœud par nœud.

## Architecture

- Un seul serveur Spring Boot lancé sous trois rôles : `api`, `scheduler` et `worker`. Ils ne se parlent qu'à travers PostgreSQL, qui sert aussi de file de jobs.
- Un worker qui plante perd son bail et un autre reprend le job sans rejouer les nœuds déjà réussis.
- Toute la pile démarre avec Docker Compose, derrière un reverse proxy HTTPS (Caddy).

## Ma part : l'application Android

- Écrite en Kotlin avec Jetpack Compose. Elle consulte, active, désactive et surveille les workflows, en suivant le contrat OpenAPI du serveur.
- L'APK se construit entièrement dans Docker, sans SDK Android sur la machine.
- Chaque écran est dessiné et testé en clair, en sombre et en français (Robolectric), avec ktlint et le lint Android dans la CI.
