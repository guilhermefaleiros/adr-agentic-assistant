# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

An API-first multi-agent system built with **Mastra + TypeScript** that helps junior and mid-level developers create high-quality Architecture Decision Records (ADRs). No frontend — interaction happens via API calls. Uses OpenAI (GPT-4o) as the LLM provider. Currently in early stage with a weather agent as a template; the ADR agents are yet to be built.

Project documentation and templates are in **Portuguese (pt-BR)**.

## Commands

```bash
npm run dev          # Start Mastra dev server with hot reload
npm run build        # Production build
npx tsc --noEmit     # TypeScript type-check (no test suite yet — use this as minimum verification)
```

### Task Runner

```bash
./run-tasks.sh tasks/<prd-folder>                          # Execute all tasks sequentially via Claude CLI
./run-tasks.sh tasks/<prd-folder> --no-skip-completed      # Re-run completed tasks
./run-tasks.sh tasks/<prd-folder> --max-turns 80           # Custom max turns (default: 50)
```

## Architecture

**Mastra agent-tool pattern** with a central registry:

- **`src/mastra/index.ts`** — Exports the `Mastra` instance; all agents must be registered here
- **`src/mastra/agents/`** — One file per agent (`Agent` class with id, instructions, model, tools)
- **`src/mastra/tools/`** — One file per tool (`createTool` with Zod input/output schemas and `execute` function)

### Adding an Agent

1. Create `src/mastra/agents/<name>-agent.ts` — define and export an `Agent`
2. Create any new tools in `src/mastra/tools/<name>-tool.ts`
3. Register the agent in `src/mastra/index.ts` by adding it to the `agents` object

### Multi-Agent Workflow Pipeline

The project uses a staged workflow for feature development managed through `.agents/`:
- **PRD creation** → **Tech Spec** → **Task breakdown** → **Task execution** → **Code review**

Templates for these stages live in `templates/` (Portuguese).

## Code Style

- TypeScript strict mode, ES2022 target, bundler module resolution
- 2-space indentation, semicolons, double quotes
- Kebab-case filenames (e.g., `weather-agent.ts`, `search-tool.ts`)
- Small, named exports — one agent or tool per file
- Agent IDs are kebab-case strings (e.g., `"weather-agent"`)
- Tool inputs/outputs validated with Zod schemas

## Key Dependencies

- **@mastra/core** — Agent and tool framework
- **zod** — Schema validation for tool I/O
- **mastra** (dev) — CLI for dev server and builds
