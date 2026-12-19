---
title: Dock
summary: Un gestionnaire de projets agentique pour macOS et iPhone, où chaque tâche est confiée à des agents IA venant de n'importe quelle source.
year: 2026
kind: Personnel
team: Solo
role: Conception et développement
stack: [Swift, SwiftUI, Swift Package Manager]
repo: https://github.com/Landry-16/dock
gallery:
  - src: ../../assets/projects/dock/projet.jpg
    alt: "Une page de projet dans Dock : backlog en mots simples et coffre de notes"
  - src: ../../assets/projects/dock/reglages.jpg
    alt: "Les réglages d'un projet : dépôt, commande de test, publication et budget"
order: 20
cover: ../../assets/projects/dock/cover.jpg
coverAlt: "La fenêtre « Agent sources » de Dock sur macOS : abonnements, API cloud et modèles locaux"
---

L'app macOS est le centre de contrôle, l'app iPhone la télécommande. On décrit une tâche en mots simples, Dock la découpe et la confie aux agents choisis.

## Ce qu'il fait

- Des sources d'agents au choix : Claude Code, Codex ou Gemini sous abonnement, des API (Anthropic, OpenAI, OpenRouter) ou des modèles locaux (Ollama, LM Studio).
- Un coffre de notes par projet, des sous-tâches, une boîte « Mon attention » pour ce qui attend une décision.
- L'iPhone retrouve son Mac sur le réseau local, et un serveur sans interface (`dock-runner`) fait avancer les projets quand le Mac est éteint.

## Détails

- Le code partagé vit dans un package Swift découpé en couches (domaine, stockage, fournisseurs, services, interface).
- Ajouter un fournisseur revient à écrire un adaptateur : le formulaire de l'interface est généré à partir de ses champs.
- Secrets dans le trousseau, données dans des fichiers JSON écrits de façon atomique.
