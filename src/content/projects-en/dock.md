---
summary: An agentic project manager for macOS and iPhone, where each task is handed to AI agents from any source.
role: Design and development
coverAlt: "Dock's “Agent sources” window on macOS: subscriptions, cloud APIs and local models"
galleryAlts:
  - "A project page in Dock: plain-words backlog and notes vault"
  - "Project settings: repository, test command, publishing and budget"
---

The macOS app is the control centre, the iPhone app the remote. You describe a task in plain words, Dock breaks it down and hands it to the chosen agents.

## What it does

- Agent sources of your choice: Claude Code, Codex or Gemini through a subscription, APIs (Anthropic, OpenAI, OpenRouter) or local models (Ollama, LM Studio).
- A notes vault per project, subtasks, and a “My attention” inbox for whatever awaits a decision.
- The iPhone finds its Mac on the local network, and a headless server (`dock-runner`) keeps projects moving while the Mac is off.

## Details

- Shared code lives in a Swift package split into layers (domain, storage, providers, services, interface).
- Adding a provider means writing an adapter: the interface form is generated from its fields.
- Secrets in the Keychain, data in atomically written JSON files.
