---
summary: A command-line AI assistant on top of a local model served by Ollama, with no LLM framework.
role: Tools, semantic cache, evaluations and memory
coverAlt: "SENSAI diagram: the terminal, web UI and API go through the agent runtime, which calls Ollama locally"
galleryAlts:
  - "A sensai chat session in the terminal, with the token count after each answer"
---

SENSAI chats in the terminal with a local model, streaming its answers. Every call goes straight through the Ollama HTTP API, with no LangChain or equivalent.

## What it does

- Tools called by the model, including running commands in a Docker sandbox and tools from MCP servers.
- Codebase search (RAG), project memory, personas and structured answers.
- A semantic cache in SQLite that serves the answer to a close enough question, and masking of emails and phone numbers.
- Quality evaluations, benchmarks, metrics, an API and a web interface.
