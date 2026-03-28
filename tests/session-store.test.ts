import { describe, expect, it } from "vitest";
import { SessionStore } from "../src/mastra/session/session-store";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe("SessionStore", () => {
  it("create deve iniciar sessão com valores padrão e UUID v4", () => {
    const store = new SessionStore();

    const session = store.create("Decisão sobre banco de dados");

    expect(typeof session.id).toBe("string");
    expect(session.id).toMatch(UUID_V4_REGEX);
    expect(session.threadId).toBe(session.id);
    expect(session.phase).toBe("interviewing");
    expect(session.questionCount).toBe(0);
    expect(session.maxQuestions).toBe(7);
    expect(session.accumulatedContext).toBe(
      "Contexto inicial: Decisão sobre banco de dados"
    );
    expect(session.createdAt).toBeInstanceOf(Date);
  });

  it("get deve retornar undefined para id inexistente", () => {
    const store = new SessionStore();

    const session = store.get("inexistente");

    expect(session).toBeUndefined();
  });

  it("get deve retornar sessão existente", () => {
    const store = new SessionStore();
    const created = store.create("Contexto inicial");

    const session = store.get(created.id);

    expect(session).toEqual(created);
  });

  it("update deve aplicar patch parcial preservando campos não alterados", () => {
    const store = new SessionStore();
    const created = store.create("Contexto inicial");

    const updated = store.update(created.id, {
      phase: "generating",
      questionCount: 3,
    });

    expect(updated).toBeDefined();
    expect(updated?.id).toBe(created.id);
    expect(updated?.createdAt).toEqual(created.createdAt);
    expect(updated?.phase).toBe("generating");
    expect(updated?.questionCount).toBe(3);
    expect(updated?.maxQuestions).toBe(7);
    expect(updated?.accumulatedContext).toBe(created.accumulatedContext);
  });

  it("update deve retornar undefined para id inexistente", () => {
    const store = new SessionStore();

    const updated = store.update("inexistente", { phase: "error" });

    expect(updated).toBeUndefined();
  });

  it("delete deve remover sessão existente e retornar true", () => {
    const store = new SessionStore();
    const created = store.create("Contexto inicial");

    const deleted = store.delete(created.id);

    expect(deleted).toBe(true);
    expect(store.get(created.id)).toBeUndefined();
  });

  it("delete deve retornar false para id inexistente", () => {
    const store = new SessionStore();

    const deleted = store.delete("inexistente");

    expect(deleted).toBe(false);
  });
});
