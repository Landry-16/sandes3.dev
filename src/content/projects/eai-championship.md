---
title: European AI Championship Paris
summary: "Un hackathon de 21 heures sur la confiance dans l'IA, organisé avec Meta et le CISPA : localiser un watermark dans des images."
year: 2026
kind: Hackathon
team: En équipe
role: Piste watermark et organisation de l'équipe
stack: [Python, PyTorch, Slurm, JURECA]
repo: https://github.com/Landry-16/hackaton_meta_20-11-2026
cover: ../../assets/projects/eai-championship/cover.jpg
coverAlt: "Trois images du jeu de validation, chacune avec la zone marquée par le watermark mise en évidence"
order: 27
---

L'étape parisienne du championnat européen d'IA, menée par le CISPA avec PoC Innovation, Meta et Epitech. Trois défis sur la confiance dans les systèmes d'IA : l'oubli machine, l'égalité de modèles servis par une API et la provenance des contenus.

## Ma piste : localiser un watermark

- Pour chaque image, retrouver la zone marquée par l'un de trois modèles de watermark (PixelSeal, TrustMark, StegaStamp), sous forme de masque.
- Des segmenteurs entraînés sur données réelles et synthétiques, un classeur de segments et un post-traitement, sur les GPU du supercalculateur JURECA.
- Vingt et une versions successives, chaque changement adopté seulement sur une validation croisée à cinq plis, avec des règles écrites contre le surapprentissage : le score public ne choisissait jamais entre deux variantes.

## Organisation

- Un tableau de messages sur une issue GitHub pour coordonner les agents de code de chaque membre, préparé la veille.
- Ce kit est devenu un modèle de dépôt réutilisable, puis le projet better-workflow.
