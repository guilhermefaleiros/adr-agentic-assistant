import type { Handler } from "hono";
import { registerApiRoute } from "@mastra/core/server";
import type { ApiRoute } from "@mastra/core/server";
import { executeAdrGenerationLoop } from "../workflows/adr-generation-workflow";
import { generateInterviewerOutput } from "../agents/interviewer-agent";
import { SessionStore, sessionStore } from "../session/session-store";

type LoggerLike = {
  info?: (message: string, meta?: Record<string, unknown>) => void;
  warn?: (message: string, meta?: Record<string, unknown>) => void;
  error?: (message: string, meta?: Record<string, unknown>) => void;
};

export type AdrRouteDeps = {
  sessionStore: SessionStore;
  generateInterviewer: typeof generateInterviewerOutput;
  executeWorkflow: typeof executeAdrGenerationLoop;
};

const DEFAULT_ESTIMATED_TOTAL = 6;

function getLoggerFromContext(c: Parameters<Handler>[0]): LoggerLike | undefined {
  const mastra = c.get("mastra");
  if (!mastra || typeof mastra !== "object") {
    return undefined;
  }

  const maybeMastra = mastra as { getLogger?: () => LoggerLike };
  return typeof maybeMastra.getLogger === "function"
    ? maybeMastra.getLogger()
    : undefined;
}

function jsonError(c: Parameters<Handler>[0], status: number, message: string) {
  return c.json({ error: message }, status as 400 | 404 | 500);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function createPostSessionHandler(deps: AdrRouteDeps): Handler {
  return async c => {
    const logger = getLoggerFromContext(c);
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return jsonError(c, 400, "Body JSON inválido.");
    }

    const initialContext = (body as { initialContext?: unknown })?.initialContext;
    if (!isNonEmptyString(initialContext)) {
      return jsonError(c, 400, "Campo 'initialContext' é obrigatório.");
    }

    try {
      const session = deps.sessionStore.create(initialContext.trim());
      const interviewerOutput = await deps.generateInterviewer({
        sessionId: session.id,
        prompt: initialContext.trim(),
      });

      if (!interviewerOutput.question) {
        return jsonError(c, 500, "Falha ao gerar a primeira pergunta da entrevista.");
      }

      deps.sessionStore.update(session.id, {
        questionCount: 1,
      });

      logger?.info?.("Sessão ADR criada", {
        sessionId: session.id,
        phase: "interviewing",
      });

      return c.json(
        {
          sessionId: session.id,
          status: "interviewing",
          question: interviewerOutput.question,
          questionNumber: 1,
          estimatedTotal: DEFAULT_ESTIMATED_TOTAL,
        },
        201
      );
    } catch (error) {
      logger?.error?.("Erro ao criar sessão ADR", { error: String(error) });
      return jsonError(c, 500, "Erro interno ao criar sessão.");
    }
  };
}

export function createPostAnswerHandler(deps: AdrRouteDeps): Handler {
  return async c => {
    const logger = getLoggerFromContext(c);
    const sessionId = c.req.param("id");
    if (!sessionId) {
      return jsonError(c, 400, "Parâmetro de sessão inválido.");
    }
    const session = deps.sessionStore.get(sessionId);
    if (!session) {
      return jsonError(c, 404, "Sessão não encontrada.");
    }

    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return jsonError(c, 400, "Body JSON inválido.");
    }

    const answer = (body as { answer?: unknown })?.answer;
    if (!isNonEmptyString(answer)) {
      return jsonError(c, 400, "Campo 'answer' é obrigatório.");
    }

    try {
      const nextCount = session.questionCount + 1;
      const updatedContext = `${session.accumulatedContext}\nResposta ${nextCount}: ${answer.trim()}`;
      deps.sessionStore.update(session.id, {
        accumulatedContext: updatedContext,
      });

      const interviewerOutput = await deps.generateInterviewer({
        sessionId: session.id,
        prompt: answer.trim(),
      });

      if (!interviewerOutput.isComplete) {
        if (!interviewerOutput.question) {
          return jsonError(c, 500, "Falha ao gerar próxima pergunta da entrevista.");
        }

        deps.sessionStore.update(session.id, {
          phase: "interviewing",
          questionCount: nextCount,
        });

        return c.json({
          sessionId: session.id,
          status: "interviewing",
          question: interviewerOutput.question,
          questionNumber: nextCount,
          estimatedTotal: DEFAULT_ESTIMATED_TOTAL,
        });
      }

      deps.sessionStore.update(session.id, {
        phase: "generating",
        questionCount: nextCount,
      });

      const generationContext = interviewerOutput.contextSummary ?? updatedContext;
      const workflowResult = await deps.executeWorkflow({
        accumulatedContext: generationContext,
      });

      deps.sessionStore.update(session.id, {
        phase: "completed",
        adr: workflowResult.adr,
        accumulatedContext: generationContext,
      });

      logger?.info?.("Entrevista encerrada e ADR gerado", {
        sessionId: session.id,
        questionCount: nextCount,
      });
      if (workflowResult.revisionCycle > 0) {
        logger?.warn?.("ADR exigiu ciclos de revisão", {
          sessionId: session.id,
          revisionCycle: workflowResult.revisionCycle,
        });
      }

      return c.json({
        sessionId: session.id,
        status: "completed",
        adr: workflowResult.adr,
      });
    } catch (error) {
      logger?.error?.("Erro ao processar resposta da sessão ADR", {
        sessionId,
        error: String(error),
      });
      deps.sessionStore.update(sessionId, { phase: "error" });
      return jsonError(c, 500, "Erro interno ao processar resposta.");
    }
  };
}

export function createGetSessionHandler(deps: AdrRouteDeps): Handler {
  return async c => {
    const sessionId = c.req.param("id");
    if (!sessionId) {
      return jsonError(c, 400, "Parâmetro de sessão inválido.");
    }
    const session = deps.sessionStore.get(sessionId);
    if (!session) {
      return jsonError(c, 404, "Sessão não encontrada.");
    }

    return c.json({
      sessionId: session.id,
      status: session.phase,
      questionNumber: session.questionCount,
      estimatedTotal: DEFAULT_ESTIMATED_TOTAL,
      adr: session.adr,
    });
  };
}

export function createAdrApiRoutes(overrides?: Partial<AdrRouteDeps>): ApiRoute[] {
  const deps: AdrRouteDeps = {
    sessionStore: overrides?.sessionStore ?? sessionStore,
    generateInterviewer: overrides?.generateInterviewer ?? generateInterviewerOutput,
    executeWorkflow: overrides?.executeWorkflow ?? executeAdrGenerationLoop,
  };

  return [
    registerApiRoute("/adr/sessions", {
      method: "POST",
      handler: createPostSessionHandler(deps),
    }),
    registerApiRoute("/adr/sessions/:id/answer", {
      method: "POST",
      handler: createPostAnswerHandler(deps),
    }),
    registerApiRoute("/adr/sessions/:id", {
      method: "GET",
      handler: createGetSessionHandler(deps),
    }),
  ] as ApiRoute[];
}
