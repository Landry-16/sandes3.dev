---
title: Notch
summary: "Une app gratuite et locale qui transforme l'encoche des MacBook en petit centre de contrôle : musique, agenda, presse-papiers, notes."
year: 2026
kind: Personnel
team: Solo
role: Conception et développement
stack: [Swift, SwiftUI, AppKit]
repo: https://github.com/Landry-16/landry_notch
order: 18
---

On survole l'encoche et elle s'ouvre en un petit hub. Le volume, la luminosité, la charge et les minuteurs s'affichent autour d'elle comme des activités en direct.

## Ce qu'elle fait

- Lecture en cours (Musique et Spotify), agenda sur sept jours avec Google et Outlook, bouton pour rejoindre un appel.
- Une étagère où déposer fichiers et liens, avec AirDrop, un historique du presse-papiers qui ignore les gestionnaires de mots de passe, des notes, un minuteur Pomodoro, un lanceur et un miroir caméra.
- Aucun compte, aucun appel réseau inutile : tout reste sur le Mac.

## Détails

- Chaque fonction est un module indépendant, et chaque couleur ou animation vient d'un thème : on ajoute un module ou un design sans toucher au cœur.
- Rien ne tourne en boucle quand on peut écouter le système : notifications, IOKit, CoreAudio.
