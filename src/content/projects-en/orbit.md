---
summary: "A self-hostable workflow platform that runs a project's life cycle, from the GitHub repository to the LinkedIn post and the portfolio entry."
role: Workflow engine, interface and desktop app
coverAlt: "Orbit's dashboard: projects orbiting by stage"
galleryAlts:
  - "Orbit's Workflows page with the verified closing workflow and its steps"
---

The main journey: I create a project, Orbit creates the GitHub repository. At the end I drop my proof (screenshots, video, link), Orbit drafts a LinkedIn post with a local AI, I approve it, then it writes the portfolio entry and suggests a CV line.

## The engine

- A trigger (project created, deadline approaching, GitHub activity, schedule) starts a chain of actions. Actions and triggers are extensions, with a documented SDK.
- Form or drag-and-drop canvas editor, YAML import and export, dry runs, parallel steps, conditions, retries and resume after failure.
- GitHub, Ollama, Obsidian, MCP and `.ics` calendar connectors.

## The rules

- Nothing goes out without human approval, and the AI only writes drafts.
- Data stays at home: local AI, encrypted secrets.
- An Electron app with a built-in PostgreSQL database (PGlite), and its macOS, Windows and Linux installers.
