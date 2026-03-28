import { Agent } from "@mastra/core/agent";
import type { ReviewerOutput } from "../types/session";
import { reviewResultTool } from "../tools/review-result-tool";

const REQUIRED_HEADERS = [
  "# ",
  "**Status**:",
  "## Contexto",
  "## Decisão",
  "## Alternativas Consideradas",
  "## Consequências",
  "## Notas",
] as const;

type ReviewerGenerateResult = {
  toolResults?: unknown[];
};

type ReviewerGenerateFn = (adrContent: string) => Promise<ReviewerGenerateResult>;

export const reviewerAgent = new Agent({
  id: "reviewer-agent",
  name: "Reviewer Agent",
  description:
    "Valida completude e qualidade do ADR e retorna veredito estruturado.",
  instructions: `
Você é o ReviewerAgent, especialista em qualidade de ADRs.

Entrada: conteúdo completo de um ADR em Markdown (pt-BR).
Saída: use obrigatoriamente a ferramenta "review-result" com:
- approved: boolean
- feedback: string

Critérios obrigatórios de validação:
1) Todas as 7 seções do formato expandido devem existir e estar preenchidas:
   - Título
   - Status
   - Contexto
   - Decisão
   - Alternativas Consideradas
   - Consequências
   - Notas
2) A seção "Alternativas Consideradas" deve ter no mínimo 2 alternativas.
3) A seção "Consequências" deve mencionar impactos positivos e negativos.

Regras:
- approved=true somente se todos os critérios forem atendidos.
- approved=false quando qualquer critério falhar.
- Quando approved=false, feedback deve listar exatamente quais seções/critérios falharam e por quê, com orientação objetiva de correção.
- Sempre responda em português (pt-BR).
  `,
  model: "openai/gpt-4o",
  tools: { reviewResultTool },
});

function extractSectionContent(markdown: string, sectionHeader: string): string | null {
  const escapedHeader = sectionHeader.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escapedHeader}\\n)([\\s\\S]*?)(?=\\n## |$)`);
  const match = markdown.match(regex);
  if (!match) {
    return null;
  }

  const content = match[2].trim();
  return content.length > 0 ? content : null;
}

function countAlternatives(text: string): number {
  const lines = text.split("\n").map(line => line.trim());
  const alternativeLines = lines.filter(line =>
    /^(\d+[\.\)]\s+|[-*]\s+)/.test(line)
  );
  return alternativeLines.length;
}

function hasPositiveAndNegativeConsequences(text: string): boolean {
  const lower = text.toLowerCase();
  const positiveHint = /(positivo|benef[ií]cio|vantagem|melhoria|ganho)/.test(lower);
  const negativeHint =
    /(negativo|risco|desvantagem|custo|trade-?off|limita[cç][aã]o|ponto negativo)/.test(
      lower
    );
  return positiveHint && negativeHint;
}

export function validateAdrForReview(adrContent: string): ReviewerOutput {
  const issues: string[] = [];

  for (const header of REQUIRED_HEADERS) {
    if (!adrContent.includes(header)) {
      issues.push(`Seção ausente: "${header}".`);
    }
  }

  const sectionChecks: Array<{ header: string; label: string }> = [
    { header: "## Contexto", label: "Contexto" },
    { header: "## Decisão", label: "Decisão" },
    { header: "## Alternativas Consideradas", label: "Alternativas Consideradas" },
    { header: "## Consequências", label: "Consequências" },
    { header: "## Notas", label: "Notas" },
  ];

  for (const section of sectionChecks) {
    const content = extractSectionContent(adrContent, section.header);
    if (!content || content === "Não informado") {
      issues.push(`Seção "${section.label}" não está preenchida adequadamente.`);
    }
  }

  const alternativesContent = extractSectionContent(
    adrContent,
    "## Alternativas Consideradas"
  );
  if (alternativesContent) {
    const alternativesCount = countAlternatives(alternativesContent);
    if (alternativesCount < 2) {
      issues.push(
        'A seção "Alternativas Consideradas" deve conter ao menos 2 alternativas claras.'
      );
    }
  }

  const consequencesContent = extractSectionContent(adrContent, "## Consequências");
  if (consequencesContent && !hasPositiveAndNegativeConsequences(consequencesContent)) {
    issues.push(
      'A seção "Consequências" deve abordar impactos positivos e negativos.'
    );
  }

  if (issues.length === 0) {
    return {
      approved: true,
      feedback: "ADR aprovado. Todos os critérios obrigatórios foram atendidos.",
    };
  }

  return {
    approved: false,
    feedback: issues.join(" "),
  };
}

function isReviewResultToolCall(toolResult: unknown): boolean {
  if (!toolResult || typeof toolResult !== "object") {
    return false;
  }

  const directToolName = (toolResult as { toolName?: unknown }).toolName;
  if (directToolName === "reviewResultTool") {
    return true;
  }

  const payloadToolName = (
    toolResult as { payload?: { toolName?: unknown } }
  ).payload?.toolName;
  return payloadToolName === "reviewResultTool";
}

function extractReviewResult(toolResult: unknown): ReviewerOutput | null {
  if (!toolResult || typeof toolResult !== "object") {
    return null;
  }

  const candidate =
    (toolResult as { result?: unknown }).result ??
    (toolResult as { payload?: { result?: unknown } }).payload?.result;

  if (!candidate || typeof candidate !== "object") {
    return null;
  }

  const approved = (candidate as { approved?: unknown }).approved;
  const feedback = (candidate as { feedback?: unknown }).feedback;
  if (typeof approved !== "boolean" || typeof feedback !== "string") {
    return null;
  }

  return { approved, feedback };
}

export function parseReviewerOutput(result: unknown): ReviewerOutput | null {
  if (!result || typeof result !== "object") {
    return null;
  }

  const toolResults = (result as ReviewerGenerateResult).toolResults;
  const reviewResult = toolResults?.find(isReviewResultToolCall);
  if (!reviewResult) {
    return null;
  }

  return extractReviewResult(reviewResult);
}

export async function generateReviewerOutput(params: {
  adrContent: string;
  generate?: ReviewerGenerateFn;
}): Promise<ReviewerOutput> {
  const generate = params.generate ?? reviewerAgent.generate.bind(reviewerAgent);
  const result = await generate(params.adrContent);
  const parsed = parseReviewerOutput(result);

  return parsed ?? validateAdrForReview(params.adrContent);
}
