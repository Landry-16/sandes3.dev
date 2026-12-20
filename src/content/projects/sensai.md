---
title: SENSAI
summary: Un assistant IA en ligne de commande, branché sur un modèle local servi par Ollama, sans framework LLM.
year: 2026
kind: École
team: Équipe de 4
role: Outils, cache sémantique, évaluations et mémoire
stack: [Python, Ollama, SQLite, Docker, React]
repo: https://github.com/EpitechPGE3-2026/G-AIA-500-PAR-5-1-sensai-3
cover: ../../assets/projects/sensai/cover.jpg
coverAlt: "Schéma de SENSAI : le terminal, l'interface web et l'API passent par le runtime d'agent, qui appelle Ollama en local"
gallery:
  - src: ../../assets/projects/sensai/terminal.jpg
    alt: "Une session sensai chat dans le terminal, avec le décompte des tokens à chaque réponse"
order: 17
featured: true
---

SENSAI discute en streaming dans le terminal avec un modèle local. Chaque appel passe directement par l'API HTTP d'Ollama, sans LangChain ni équivalent.

## Ce qu'il sait faire

- Des outils appelés par le modèle, dont l'exécution de commandes dans un bac à sable Docker et les outils de serveurs MCP.
- Une recherche dans le code du projet (RAG), une mémoire de projet, des personas et des réponses structurées.
- Un cache sémantique en SQLite qui resert la réponse d'une question assez proche, et le masquage des e-mails et numéros de téléphone.
- Des évaluations de qualité, des benchmarks, des métriques, une API et une interface web.
