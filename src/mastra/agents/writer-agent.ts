import { Agent } from "@mastra/core/agent";

const REQUIRED_SECTIONS = [
  "## Contexto",
  "## Decisão",
  "## Alternativas Consideradas",
  "## Consequências",
  "## Notas",
] as const;

export const writerAgent = new Agent({
  id: "writer-agent",
  name: "Writer Agent",
  description:
    "Transforma contexto acumulado da entrevista em ADR completo no formato expandido.",
  instructions: `
Você é o WriterAgent, especialista em redigir ADRs em português (pt-BR).

Sua tarefa é receber o contexto acumulado da entrevista e retornar um ADR em Markdown válido, seguindo exatamente esta estrutura:

# [Título]

**Status**: Proposto

## Contexto
## Decisão
## Alternativas Consideradas
## Consequências
## Notas

Regras obrigatórias:
- Sempre inclua todas as seções acima.
- O campo de status deve ser exatamente "Proposto".
- Nunca invente informações. Use apenas o conteúdo fornecido no contexto.
- Se uma informação não estiver disponível, escreva "Não informado" na seção correspondente.
- Responda somente com o Markdown do ADR final.
  `,
  model: "openai/gpt-4o",
});

type WriterGenerateFn = (prompt: string) => Promise<{ text?: string }>;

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

export function normalizeAdrMarkdown(raw: string): string {
  const trimmed = raw.trim();
  const titleMatch = trimmed.match(/^#\s+(.+)$/m);
  const title = titleMatch?.[1]?.trim() || "ADR sem título";

  const lines = [`# ${title}`, "", "**Status**: Proposto", ""];

  for (const section of REQUIRED_SECTIONS) {
    const content = extractSectionContent(trimmed, section) ?? "Não informado";
    lines.push(section);
    lines.push(content);
    lines.push("");
  }

  return lines.join("\n").trim();
}

export async function generateWriterAdr(params: {
  accumulatedContext: string;
  generate?: WriterGenerateFn;
}): Promise<string> {
  const generate = params.generate ?? writerAgent.generate.bind(writerAgent);
  const result = await generate(params.accumulatedContext);
  const text = result.text?.trim() ?? "";

  return normalizeAdrMarkdown(text);
}
