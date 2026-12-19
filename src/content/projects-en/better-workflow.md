---
summary: "A cockpit to run AI agents as a hackathon team: versioned brief, task board, one thread and one agent per task."
role: Design and development
coverAlt: "The better-workflow kanban board: tasks to do, in progress, to review and done, with their owner"
galleryAlts:
  - "A project's cockpit: getting started, published brief and main chat"
  - "A task thread, where the team talks with its owner"
---

Born after the European AI Championship in Paris. The lead publishes the brief and decisions, each task has its thread and its agent, and the project keeps going when the lead changes or an agent hits its limit.

## What it does

- A main chat for the lead, a versioned brief and a kanban board synced with the repository's issues and GitHub Project.
- Real GitHub repository creation and one-click breakdown of the brief into tasks.
- A local executor on macOS and Ubuntu that runs Claude Code or Codex per task, coordinated by a main agent.

## Details

- The server calls no AI provider: agents run on each person's machine.
- Built in batches, from a specification and an approved Figma mockup.
- It turns the earlier hackathon kit (agent rules, message board, checklists, experiment protocol) into an app.
