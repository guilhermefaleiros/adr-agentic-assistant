import { z } from "zod";
import { generateReviewerOutput } from "../agents/reviewer-agent";
import { generateWriterAdr } from "../agents/writer-agent";
import { createStep, createWorkflow } from "@mastra/core/workflows";

export const adrGenerationWorkflowInputSchema = z.object({
  accumulatedContext: z.string().min(1),
});

export const adrGenerationWorkflowOutputSchema = z.object({
  adr: z.string(),
});

type WriterExecutor = (accumulatedContext: string) => Promise<string>;
type ReviewerExecutor = (adrDraft: string) => Promise<{
  approved: boolean;
  feedback?: string;
}>;

export function buildRevisionPrompt(params: {
  accumulatedContext: string;
  adrDraft: string;
  feedback: string;
  revisionCycle: number;
}): string {
  return [
    params.accumulatedContext,
    "",
    "ADR atual para revisão:",
    params.adrDraft,
    "",
    `Feedback da revisão (ciclo ${params.revisionCycle}):`,
    params.feedback,
    "",
    "Reescreva o ADR mantendo o formato expandido e corrigindo os pontos levantados.",
  ].join("\n");
}

export async function executeAdrGenerationLoop(params: {
  accumulatedContext: string;
  writerExecutor?: WriterExecutor;
  reviewerExecutor?: ReviewerExecutor;
}): Promise<{
  adr: string;
  revisionCycle: number;
}> {
  const writerExecutor =
    params.writerExecutor ??
    (async (context: string) => generateWriterAdr({ accumulatedContext: context }));
  const reviewerExecutor =
    params.reviewerExecutor ??
    (async (adrDraft: string) => generateReviewerOutput({ adrContent: adrDraft }));

  let revisionCycle = 0;
  let adrDraft = await writerExecutor(params.accumulatedContext);

  while (true) {
    const reviewResult = await reviewerExecutor(adrDraft);
    if (reviewResult.approved) {
      return { adr: adrDraft, revisionCycle };
    }

    if (revisionCycle >= 2) {
      return { adr: adrDraft, revisionCycle };
    }

    revisionCycle += 1;
    const feedback = reviewResult.feedback ?? "Sem feedback detalhado do revisor.";
    const revisionPrompt = buildRevisionPrompt({
      accumulatedContext: params.accumulatedContext,
      adrDraft,
      feedback,
      revisionCycle,
    });
    adrDraft = await writerExecutor(revisionPrompt);
  }
}

const adrGenerationStep = createStep({
  id: "adr-generation-step",
  description:
    "Executa a orquestração determinística writer -> reviewer com até 2 ciclos de revisão.",
  inputSchema: adrGenerationWorkflowInputSchema,
  outputSchema: adrGenerationWorkflowOutputSchema,
  execute: async ({ inputData }) => {
    const { adr } = await executeAdrGenerationLoop({
      accumulatedContext: inputData.accumulatedContext,
    });

    return { adr };
  },
});

export const adrGenerationWorkflow = createWorkflow({
  id: "adr-generation-workflow",
  inputSchema: adrGenerationWorkflowInputSchema,
  outputSchema: adrGenerationWorkflowOutputSchema,
})
  .then(adrGenerationStep)
  .commit();
