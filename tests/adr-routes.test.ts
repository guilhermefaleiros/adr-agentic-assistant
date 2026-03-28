import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";
import {
  createGetSessionHandler,
  createPostAnswerHandler,
  createPostSessionHandler,
  type AdrRouteDeps,
} from "../src/mastra/api/adr-routes";
import { SessionStore } from "../src/mastra/session/session-store";

function createTestApp(deps: AdrRouteDeps): Hono {
  const app = new Hono();
  app.post("/adr/sessions", createPostSessionHandler(deps));
  app.post("/adr/sessions/:id/answer", createPostAnswerHandler(deps));
  app.get("/adr/sessions/:id", createGetSessionHandler(deps));
  return app;
}

describe("ADR API Routes", () => {
  it("POST /sessions cria sessão e retorna primeira pergunta", async () => {
    const deps: AdrRouteDeps = {
      sessionStore: new SessionStore(),
      generateInterviewer: vi.fn().mockResolvedValue({
        isComplete: false,
        question: "Qual problema arquitetural você quer resolver?",
      }),
      executeWorkflow: vi.fn(),
    };
    const app = createTestApp(deps);

    const response = await app.request("/adr/sessions", {
      method: "POST",
      body: JSON.stringify({ initialContext: "Precisamos escalar a API" }),
      headers: { "content-type": "application/json" },
    });
    const json = await response.json();

    expect(response.status).toBe(201);
    expect(json.sessionId).toBeTypeOf("string");
    expect(json.status).toBe("interviewing");
    expect(json.question).toBeTypeOf("string");
  });

  it("POST /sessions/:id/answer em sequência retorna ADR ao completar", async () => {
    const sessionStore = new SessionStore();
    const interviewerMock = vi
      .fn()
      .mockResolvedValueOnce({
        isComplete: false,
        question: "Pergunta inicial?",
      })
      .mockResolvedValueOnce({
        isComplete: false,
        question: "Pergunta de follow-up?",
      })
      .mockResolvedValueOnce({
        isComplete: true,
        contextSummary: "Resumo final para geração do ADR",
      });

    const deps: AdrRouteDeps = {
      sessionStore,
      generateInterviewer: interviewerMock,
      executeWorkflow: vi.fn().mockResolvedValue({
        adr: "# ADR Final",
        revisionCycle: 1,
      }),
    };
    const app = createTestApp(deps);

    const createResponse = await app.request("/adr/sessions", {
      method: "POST",
      body: JSON.stringify({ initialContext: "Contexto inicial" }),
      headers: { "content-type": "application/json" },
    });
    const createJson = await createResponse.json();
    const sessionId = createJson.sessionId as string;

    const firstAnswerResponse = await app.request(`/adr/sessions/${sessionId}/answer`, {
      method: "POST",
      body: JSON.stringify({ answer: "Resposta 1" }),
      headers: { "content-type": "application/json" },
    });
    const firstAnswerJson = await firstAnswerResponse.json();

    expect(firstAnswerResponse.status).toBe(200);
    expect(firstAnswerJson.status).toBe("interviewing");

    const secondAnswerResponse = await app.request(`/adr/sessions/${sessionId}/answer`, {
      method: "POST",
      body: JSON.stringify({ answer: "Resposta 2" }),
      headers: { "content-type": "application/json" },
    });
    const secondAnswerJson = await secondAnswerResponse.json();

    expect(secondAnswerResponse.status).toBe(200);
    expect(secondAnswerJson.status).toBe("completed");
    expect(secondAnswerJson.adr).toBe("# ADR Final");
  });

  it("GET /sessions/:id retorna estado da sessão", async () => {
    const sessionStore = new SessionStore();
    const deps: AdrRouteDeps = {
      sessionStore,
      generateInterviewer: vi.fn().mockResolvedValue({
        isComplete: false,
        question: "Pergunta inicial?",
      }),
      executeWorkflow: vi.fn(),
    };
    const app = createTestApp(deps);

    const createResponse = await app.request("/adr/sessions", {
      method: "POST",
      body: JSON.stringify({ initialContext: "Contexto inicial" }),
      headers: { "content-type": "application/json" },
    });
    const createJson = await createResponse.json();
    const sessionId = createJson.sessionId as string;

    const getResponse = await app.request(`/adr/sessions/${sessionId}`, {
      method: "GET",
    });
    const getJson = await getResponse.json();

    expect(getResponse.status).toBe(200);
    expect(getJson.sessionId).toBe(sessionId);
    expect(getJson.status).toBe("interviewing");
  });

  it("POST /sessions/:id/answer com ID inexistente retorna 404", async () => {
    const deps: AdrRouteDeps = {
      sessionStore: new SessionStore(),
      generateInterviewer: vi.fn(),
      executeWorkflow: vi.fn(),
    };
    const app = createTestApp(deps);

    const response = await app.request("/adr/sessions/inexistente/answer", {
      method: "POST",
      body: JSON.stringify({ answer: "Teste" }),
      headers: { "content-type": "application/json" },
    });
    const json = await response.json();

    expect(response.status).toBe(404);
    expect(json.error).toContain("Sessão não encontrada");
  });

  it("POST /sessions sem initialContext retorna 400", async () => {
    const deps: AdrRouteDeps = {
      sessionStore: new SessionStore(),
      generateInterviewer: vi.fn(),
      executeWorkflow: vi.fn(),
    };
    const app = createTestApp(deps);

    const response = await app.request("/adr/sessions", {
      method: "POST",
      body: JSON.stringify({}),
      headers: { "content-type": "application/json" },
    });

    expect(response.status).toBe(400);
  });

  it("POST /sessions/:id/answer sem answer retorna 400", async () => {
    const sessionStore = new SessionStore();
    const deps: AdrRouteDeps = {
      sessionStore,
      generateInterviewer: vi.fn().mockResolvedValue({
        isComplete: false,
        question: "Pergunta inicial?",
      }),
      executeWorkflow: vi.fn(),
    };
    const app = createTestApp(deps);

    const createResponse = await app.request("/adr/sessions", {
      method: "POST",
      body: JSON.stringify({ initialContext: "Contexto inicial" }),
      headers: { "content-type": "application/json" },
    });
    const createJson = await createResponse.json();
    const sessionId = createJson.sessionId as string;

    const response = await app.request(`/adr/sessions/${sessionId}/answer`, {
      method: "POST",
      body: JSON.stringify({}),
      headers: { "content-type": "application/json" },
    });

    expect(response.status).toBe(400);
  });
});
