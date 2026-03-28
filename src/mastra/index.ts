import { Mastra } from "@mastra/core";
import { interviewerAgent } from "./agents/interviewer-agent";
import { reviewerAgent } from "./agents/reviewer-agent";
import { writerAgent } from "./agents/writer-agent";
import { createAdrApiRoutes } from "./api/adr-routes";
import { adrGenerationWorkflow } from "./workflows/adr-generation-workflow";

export const mastra = new Mastra({
  agents: { interviewerAgent, writerAgent, reviewerAgent },
  workflows: { adrGenerationWorkflow },
  server: {
    apiRoutes: createAdrApiRoutes(),
  },
});
