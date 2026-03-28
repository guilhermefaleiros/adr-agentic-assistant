import { describe, expect, it, vi } from "vitest";
import {
  generateInterviewerOutput,
  parseInterviewerOutput,
} from "../src/mastra/agents/interviewer-agent";

describe("InterviewerAgent", () => {
  it("parser deve mapear tool result para InterviewerOutput completo", () => {
    const parsed = parseInterviewerOutput({
      toolResults: [
        {
          toolName: "completeInterviewTool",
          result: {
            isComplete: true,
            contextSummary: "Resumo final da entrevista",
          },
        },
      ],
    });

    expect(parsed).toEqual({
      isComplete: true,
      contextSummary: "Resumo final da entrevista",
    });
  });

  it("retorna isComplete=false nas primeiras perguntas", async () => {
    const mockedGenerate = vi.fn().mockResolvedValue({
      text: "Qual problema arquitetural vocês estão tentando resolver?",
    });

    const output = await generateInterviewerOutput({
      sessionId: "session-1",
      prompt: "Contexto inicial",
      generate: mockedGenerate,
    });

    expect(output).toEqual({
      isComplete: false,
      question: "Qual problema arquitetural vocês estão tentando resolver?",
    });
    expect(mockedGenerate).toHaveBeenCalledWith("Contexto inicial", {
      memory: {
        thread: "session-1",
        resource: "session-1",
      },
      toolChoice: "auto",
      maxSteps: 7,
    });
  });

  it("sequência de 3 chamadas com mesmo threadId preserva histórico", async () => {
    const historyByThread = new Map<string, string[]>();
    const mockedGenerate = vi.fn(async (prompt: string, options: { memory: { thread: string; resource: string } }) => {
      const history = historyByThread.get(options.memory.thread) ?? [];
      history.push(prompt);
      historyByThread.set(options.memory.thread, history);

      return {
        text: `Pergunta ${history.length}: detalhe adicional necessário`,
      };
    });

    await generateInterviewerOutput({
      sessionId: "session-abc",
      prompt: "Contexto inicial",
      generate: mockedGenerate,
    });
    await generateInterviewerOutput({
      sessionId: "session-abc",
      prompt: "Resposta 1",
      generate: mockedGenerate,
    });
    await generateInterviewerOutput({
      sessionId: "session-abc",
      prompt: "Resposta 2",
      generate: mockedGenerate,
    });

    expect(historyByThread.get("session-abc")).toEqual([
      "Contexto inicial",
      "Resposta 1",
      "Resposta 2",
    ]);
  });

  it("após 7 chamadas deve retornar isComplete=true", async () => {
    const callCountByThread = new Map<string, number>();
    const mockedGenerate = vi.fn(async (_prompt: string, options: { memory: { thread: string; resource: string } }) => {
      const previousCount = callCountByThread.get(options.memory.thread) ?? 0;
      const nextCount = previousCount + 1;
      callCountByThread.set(options.memory.thread, nextCount);

      if (nextCount >= 7) {
        return {
          toolResults: [
            {
              toolName: "completeInterviewTool",
              result: {
                isComplete: true,
                contextSummary: "Resumo após 7 interações",
              },
            },
          ],
        };
      }

      return { text: `Pergunta ${nextCount}` };
    });

    let output = { isComplete: false };
    for (let i = 0; i < 7; i++) {
      output = await generateInterviewerOutput({
        sessionId: "session-limit",
        prompt: `Mensagem ${i + 1}`,
        generate: mockedGenerate,
      });
    }

    expect(output).toEqual({
      isComplete: true,
      contextSummary: "Resumo após 7 interações",
    });
    expect(callCountByThread.get("session-limit")).toBe(7);
  });
});
