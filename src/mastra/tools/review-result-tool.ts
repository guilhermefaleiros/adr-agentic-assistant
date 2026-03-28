import { createTool } from "@mastra/core/tools";
import { z } from "zod";

export const reviewResultTool = createTool({
  id: "review-result",
  description:
    "Retorna o resultado estruturado da revisão do ADR com aprovação e feedback.",
  inputSchema: z.object({
    approved: z.boolean().describe("Indica se o ADR foi aprovado"),
    feedback: z
      .string()
      .describe("Feedback específico e acionável sobre ajustes necessários"),
  }),
  outputSchema: z.object({
    approved: z.boolean(),
    feedback: z.string(),
  }),
  execute: async ({ approved, feedback }) => {
    return {
      approved,
      feedback,
    };
  },
});
