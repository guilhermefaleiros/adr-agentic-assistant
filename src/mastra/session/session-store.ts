import { randomUUID } from "crypto";
import type { SessionPatch, SessionState } from "../types/session";

export class SessionStore {
  private readonly sessions = new Map<string, SessionState>();

  create(initialContext: string): SessionState {
    const id = randomUUID();
    const session: SessionState = {
      id,
      threadId: id,
      phase: "interviewing",
      questionCount: 0,
      maxQuestions: 7,
      accumulatedContext: `Contexto inicial: ${initialContext}`,
      createdAt: new Date(),
    };

    this.sessions.set(id, session);
    return session;
  }

  get(id: string): SessionState | undefined {
    return this.sessions.get(id);
  }

  update(id: string, patch: SessionPatch): SessionState | undefined {
    const existing = this.sessions.get(id);
    if (!existing) {
      return undefined;
    }

    const updated: SessionState = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
    };

    this.sessions.set(id, updated);
    return updated;
  }

  delete(id: string): boolean {
    return this.sessions.delete(id);
  }
}

export const sessionStore = new SessionStore();
