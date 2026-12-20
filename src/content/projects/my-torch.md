---
title: my_torch
summary: Un réseau de neurones écrit de zéro avec numpy, qui dit si une position d'échecs est un échec, un mat ou rien.
year: 2026
kind: École
team: Équipe de 2
role: Réseau, entraînement et mesures
stack: [Python, numpy, C++17]
repo: https://github.com/EpitechPGE3-2026/G-CNA-501-PAR-5-1-mytorch-9
cover: ../../assets/projects/my-torch/cover.jpg
coverAlt: "Schéma de my_torch : une position d'échecs encodée en 781 entrées, le réseau, les trois classes, et le générateur C++ qui écrit le fichier .nn lu par l'analyseur Python"
gallery:
  - src: ../../assets/projects/my-torch/confusion.jpg
    alt: "Matrice de confusion du grand réseau sur le jeu de test"
  - src: ../../assets/projects/my-torch/tailles.jpg
    alt: "Courbes d'entraînement des réseaux small, medium et large"
order: 16
featured: true
---

Pour chaque échiquier en notation FEN, l'analyseur répond `Nothing`, `Check` ou `Checkmate`, avec la couleur. Aucune bibliothèque d'apprentissage : la propagation, les gradients et les optimiseurs sont écrits à la main.

## Deux modules

- **Le générateur** (C++17) écrit des réseaux vierges à partir d'un fichier de configuration et vérifie chaque réglage.
- **L'analyseur** (Python et numpy) charge un réseau, l'entraîne et prédit. Le format `.nn`, en JSON, fait le lien entre les deux.

## Points clés

- SGD, momentum et Adam, cinq types de décroissance du taux d'apprentissage, L2, dropout et arrêt anticipé.
- La couleur n'est pas apprise mais déduite des règles : le plateau est retourné quand c'est aux noirs de jouer, ce qui double les exemples utiles.
- Recherche aléatoire des hyperparamètres en parallèle, et un banc de mesures (OpenBLAS, optimiseurs, tailles de réseau) documenté avec ses courbes.
