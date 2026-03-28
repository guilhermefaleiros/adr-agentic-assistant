# Agentic Assistant for ADR Creation

An API built with **Mastra + TypeScript** to run an architectural interview and generate an **ADR (Architecture Decision Record)** in Markdown.

The system uses multiple agents:
- **Interviewer Agent**: asks clarification questions.
- **Writer Agent**: writes the ADR in an expanded format.
- **Reviewer Agent**: validates quality/completeness before delivery.

## Methodology

This project was developed using **Spec-Driven Development**.

That means implementation was guided by specification artifacts before coding:
- PRD (`tasks/prd-adr-assistant/prd.md`)
- Tech Spec (`tasks/prd-adr-assistant/techspec.md`)
- Task breakdown (`tasks/prd-adr-assistant/tasks.md` and `*_task.md` files)

## How It Works

Main flow:
1. Client creates a session with initial context.
2. API returns the first interview question.
3. Client replies iteratively.
4. When the interview ends, the API runs the Writer -> Reviewer workflow (with up to 2 review cycles).
5. API returns the final ADR in the same answer endpoint.

## Stack

- `@mastra/core`
- `mastra` (CLI/dev server)
- `zod`
- `hono` (custom routes via `registerApiRoute`)
- `vitest`

## Main Structure

```text
src/mastra/
  agents/
    interviewer-agent.ts
    writer-agent.ts
    reviewer-agent.ts
  tools/
    complete-interview-tool.ts
    review-result-tool.ts
  workflows/
    adr-generation-workflow.ts
  api/
    adr-routes.ts
  session/
    session-store.ts
  index.ts
```

## Prerequisites

- Node.js 20+
- npm
- OpenAI key in `.env`:

```bash
OPENAI_API_KEY=your_token_here
```

## Running the Project

Install dependencies:

```bash
npm install
```

Run in development mode:

```bash
npm run dev
```

Useful validations:

```bash
npm run test:unit
npx tsc --noEmit
npm run build
```

## ADR API

Routes are exposed under `/adr/*`.

Default local base URL:

```text
http://localhost:4111
```

### 1) Create session

`POST /adr/sessions`

```bash
curl -s -X POST http://localhost:4111/adr/sessions \
  -H "Content-Type: application/json" \
  -d '{
    "initialContext": "We need to decide between PostgreSQL and MongoDB for the new service."
  }'
```

Expected response (example):

```json
{
  "sessionId": "uuid",
  "status": "interviewing",
  "question": "What is the main non-functional requirement for this decision?",
  "questionNumber": 1,
  "estimatedTotal": 6
}
```

### 2) Answer question

`POST /adr/sessions/:id/answer`

```bash
curl -s -X POST http://localhost:4111/adr/sessions/<SESSION_ID>/answer \
  -H "Content-Type: application/json" \
  -d '{
    "answer": "We need strong consistency and complex relational queries."
  }'
```

While the interview is still in progress, it returns the next question:

```json
{
  "sessionId": "uuid",
  "status": "interviewing",
  "question": "Which alternatives did you evaluate?",
  "questionNumber": 2,
  "estimatedTotal": 6
}
```

When the interview is completed, it returns the final ADR:

```json
{
  "sessionId": "uuid",
  "status": "completed",
  "adr": "# ADR: ... (full markdown)"
}
```

### 3) Get session state

`GET /adr/sessions/:id`

```bash
curl -s http://localhost:4111/adr/sessions/<SESSION_ID>
```

Example response:

```json
{
  "sessionId": "uuid",
  "status": "interviewing",
  "questionNumber": 2,
  "estimatedTotal": 6
}
```

## Common API Errors

Default format:

```json
{ "error": "message in pt-BR" }
```

Implemented cases:
- `400`: invalid body or missing required fields (`initialContext`, `answer`).
- `404`: session not found.
- `500`: internal failure during interview/generation.

## Full Flow Example (quick script)

```bash
# 1) create session
SESSION_ID=$(curl -s -X POST http://localhost:4111/adr/sessions \
  -H "Content-Type: application/json" \
  -d '{"initialContext":"Database decision for payments service"}' | jq -r '.sessionId')

echo "Session: $SESSION_ID"

# 2) send answers until completion
curl -s -X POST http://localhost:4111/adr/sessions/$SESSION_ID/answer \
  -H "Content-Type: application/json" \
  -d '{"answer":"We need ACID and traceability."}'

curl -s -X POST http://localhost:4111/adr/sessions/$SESSION_ID/answer \
  -H "Content-Type: application/json" \
  -d '{"answer":"Alternatives: PostgreSQL and MongoDB. Criterion: consistency."}'
```

If you prefer, use `tests/adr-routes.test.ts` as the HTTP contract reference.
