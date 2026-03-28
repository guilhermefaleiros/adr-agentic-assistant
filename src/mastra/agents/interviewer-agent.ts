import { Agent } from "@mastra/core/agent";
import { MockMemory } from "@mastra/core/memory";
import type { InterviewerOutput } from "../types/session";
import { completeInterviewTool } from "../tools/complete-interview-tool";

type InterviewGenerateResult = {
  text?: string;
  toolResults?: unknown[];
};

type InterviewGenerateFn = (
  prompt: string,
  options: {
    memory: {
      thread: string;
      resource: string;
    };
    toolChoice: "auto";
    maxSteps: number;
  }
) => Promise<InterviewGenerateResult>;

export const interviewerAgent = new Agent({
  id: "interviewer-agent",
  name: "Interviewer Agent",
  description:
    "Conduz entrevista de clarificação para coletar contexto arquitetural para um ADR.",
  instructions: `
Você é o InterviewerAgent, especialista em entrevistas para criação de ADR.

Responda sempre em português (pt-BR), com objetividade.

Objetivo:
- Fazer perguntas de clarificação para preencher lacunas do ADR.
- Cobrir os eixos:
  1) Contexto do problema e motivação
  2) Alternativas consideradas e descartes
  3) Critérios de decisão
  4) Consequências positivas e negativas

Regras:
- Faça apenas 1 pergunta por resposta quando ainda faltar contexto.
- Limite máximo de 7 perguntas no total.
- Encerre antes se já houver contexto suficiente.
- Quando encerrar, invoque a ferramenta "complete-interview" com "contextSummary" claro e estruturado.
- Não invoque a ferramenta se ainda faltar informação essencial.
  `,
  model: "openai/gpt-4o",
  tools: { completeInterviewTool },
  memory: new MockMemory({
    enableMessageHistory: true,
  }),
});

function parseCompleteInterviewResult(result: unknown): string | undefined {
  if (!result || typeof result !== "object") {
    return undefined;
  }

  const maybeSummary = (result as { contextSummary?: unknown }).contextSummary;
  return typeof maybeSummary === "string" ? maybeSummary : undefined;
}

function isCompleteInterviewToolResult(toolResult: unknown): boolean {
  if (!toolResult || typeof toolResult !== "object") {
    return false;
  }

  const directToolName = (toolResult as { toolName?: unknown }).toolName;
  if (directToolName === "completeInterviewTool") {
    return true;
  }

  const payloadToolName = (
    toolResult as { payload?: { toolName?: unknown } }
  ).payload?.toolName;

  return payloadToolName === "completeInterviewTool";
}

function extractToolResultPayload(toolResult: unknown): unknown {
  if (!toolResult || typeof toolResult !== "object") {
    return undefined;
  }

  const directResult = (toolResult as { result?: unknown }).result;
  if (directResult !== undefined) {
    return directResult;
  }

  return (toolResult as { payload?: { result?: unknown } }).payload?.result;
}

export function parseInterviewerOutput(result: unknown): InterviewerOutput {
  const typedResult = result as InterviewGenerateResult;
  const completionResult = typedResult.toolResults?.find(isCompleteInterviewToolResult);

  if (completionResult) {
    const contextSummary = parseCompleteInterviewResult(
      extractToolResultPayload(completionResult)
    );
    return {
      isComplete: true,
      contextSummary,
    };
  }

  return {
    isComplete: false,
    question: typedResult.text?.trim(),
  };
}

export async function generateInterviewerOutput(params: {
  sessionId: string;
  prompt: string;
  generate?: InterviewGenerateFn;
}): Promise<InterviewerOutput> {
  const generate = params.generate ?? interviewerAgent.generate.bind(interviewerAgent);
  const result = await generate(params.prompt, {
    memory: {
      thread: params.sessionId,
      resource: params.sessionId,
    },
    toolChoice: "auto",
    maxSteps: 7,
  });

  return parseInterviewerOutput(result);
}
