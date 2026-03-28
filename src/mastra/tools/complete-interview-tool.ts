import { createTool } from "@mastra/core/tools";
import { z } from "zod";

export const completeInterviewTool = createTool({
  id: "complete-interview",
  description:
    "Encerra a entrevista quando já há contexto suficiente para escrever o ADR.",
  inputSchema: z.object({
    contextSummary: z
      .string()
      .min(1)
      .describe("Resumo estruturado do contexto coletado na entrevista"),
  }),
  outputSchema: z.object({
    isComplete: z.literal(true),
    contextSummary: z.string(),
  }),
  execute: async ({ contextSummary }) => {
    return {
      isComplete: true as const,
      contextSummary,
    };
  },
});
