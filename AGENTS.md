# Repository Guidelines

## Project Structure & Module Organization
Core runtime code lives under `src/mastra/`.

- `src/mastra/index.ts`: registry entry point that exports the `mastra` instance.
- `src/mastra/agents/`: one file per agent (current reference: `weather-agent.ts`).
- `src/mastra/tools/`: one file per tool (current reference: `weather-tool.ts`).
- `src/mastra/types/`: shared type definitions (directory already present; keep type files focused and domain-specific).

Project planning artifacts live under `tasks/`:

- `tasks/<prd-name>/prd.md`
- `tasks/<prd-name>/techspec.md`
- `tasks/<prd-name>/tasks.md`
- `tasks/<prd-name>/<N>_task.md`

Use `templates/` as the source for new PRD/Tech Spec/Task documents. The helper script `run-tasks.sh` automates sequential task execution for a PRD folder.

## Build, Test, and Development Commands
Run commands from the repository root.

- `npm run dev`: starts Mastra in development mode.
- `npm run build`: creates the production build.
- `npx tsc --noEmit`: strict TypeScript type-check.
- `npm run test:unit`: runs unit tests with Vitest.

Current note: the `tests/` directory exists but may be empty in early stages. Keep `npm run build` and `npx tsc --noEmit` as minimum validation for every change.

## Coding Style & Naming Conventions
- Language: TypeScript (strict mode, ES2022 modules).
- Formatting: 2-space indentation, semicolons, double quotes.
- Exports: prefer small, named exports.
- File names: kebab-case and purpose-based (`interviewer-agent.ts`, `reviewer-tool.ts`).
- Agent IDs: stable string IDs (e.g., `"weather-agent"`).
- Tool contracts: validate inputs/outputs with Zod schemas.

Keep each file focused on one responsibility (single agent, tool, route module, or store module).

## Testing Guidelines
Preferred test framework: Vitest (`npm run test:unit`).

When adding tests:

- Place test files near the related module or under `tests/`.
- Use clear names like `weather-tool.test.ts`.
- Cover both success and failure paths, especially schema validation and agent/tool integration boundaries.

Before opening a PR, run:

1. `npm run build`
2. `npx tsc --noEmit`
3. `npm run test:unit` (when tests exist)

## Commit & Pull Request Guidelines
Use short, imperative commit messages. Conventional commit style is recommended:

- `feat: add reviewer agent`
- `fix: validate empty session answer`
- `chore: align task templates`

PRs should include:

- concise summary of what changed;
- impacted modules/files;
- any prompt/tool behavior changes;
- linked issue/task (if applicable);
- logs or request/response examples when API behavior changes.

## Security & Configuration Tips
- Store secrets only in `.env`; never commit credentials.
- Required key for OpenAI-backed agents: `OPENAI_API_KEY`.
- `.mastra/`, `dist/`, and `node_modules/` should remain untracked.
- Avoid logging sensitive user/project context in plain text when implementing new routes, tools, or workflows.

## Agentic Workflow Notes
For multi-step feature delivery in this repository, follow the existing artifact flow:

1. Define/maintain `prd.md`.
2. Derive implementation details in `techspec.md`.
3. Break down execution in `tasks.md` + `<N>_task.md` files.
4. Implement incrementally, marking completed items in `tasks.md`.

If using `run-tasks.sh`, ensure the target PRD folder contains `prd.md`, `techspec.md`, and `tasks.md` before execution.
