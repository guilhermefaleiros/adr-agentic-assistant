import { describe, expect, it, vi } from "vitest";
import {
  generateReviewerOutput,
  parseReviewerOutput,
  validateAdrForReview,
} from "../src/mastra/agents/reviewer-agent";

const validAdr = `# ADR: Uso de Cache Distribuído

**Status**: Proposto

## Contexto
A aplicação apresenta latência alta em leituras frequentes.

## Decisão
Adotar Redis como cache distribuído.

## Alternativas Consideradas
1. Manter apenas o banco relacional.
2. Implementar cache local por instância.

## Consequências
Impacto positivo: redução de latência e melhor experiência. Impacto negativo: aumento de custo operacional e complexidade.

## Notas
Revisar decisão em 90 dias.
`;

describe("ReviewerAgent", () => {
  it("parser de ReviewerOutput extrai saída da ferramenta mockada", () => {
    const parsed = parseReviewerOutput({
      toolResults: [
        {
          toolName: "reviewResultTool",
          result: {
            approved: false,
            feedback: "Seção Decisão incompleta.",
          },
        },
      ],
    });

    expect(parsed).toEqual({
      approved: false,
      feedback: "Seção Decisão incompleta.",
    });
  });

  it("ADR válido retorna approved=true", async () => {
    const mockedGenerate = vi.fn().mockResolvedValue({
      toolResults: [
        {
          toolName: "reviewResultTool",
          result: {
            approved: true,
            feedback: "ADR aprovado. Todos os critérios obrigatórios foram atendidos.",
          },
        },
      ],
    });

    const output = await generateReviewerOutput({
      adrContent: validAdr,
      generate: mockedGenerate,
    });

    expect(output.approved).toBe(true);
  });

  it("ADR com seção ausente retorna approved=false com feedback descritivo", () => {
    const invalidAdr = validAdr.replace("## Alternativas Consideradas", "## Alternativas");

    const output = validateAdrForReview(invalidAdr);

    expect(output.approved).toBe(false);
    expect(output.feedback).toContain("Alternativas Consideradas");
  });

  it("ADR com apenas 1 alternativa retorna approved=false", () => {
    const invalidAdr = validAdr.replace(
      /## Alternativas Consideradas[\s\S]*?## Consequências/m,
      `## Alternativas Consideradas
1. Manter apenas o banco relacional.

## Consequências`
    );

    const output = validateAdrForReview(invalidAdr);

    expect(output.approved).toBe(false);
    expect(output.feedback).toContain("ao menos 2 alternativas");
  });

  it("ADR com consequências apenas positivas retorna approved=false", () => {
    const invalidAdr = `# ADR: Uso de Cache Distribuído

**Status**: Proposto

## Contexto
A aplicação apresenta latência alta em leituras frequentes.

## Decisão
Adotar Redis como cache distribuído.

## Alternativas Consideradas
1. Manter apenas o banco relacional.
2. Implementar cache local por instância.

## Consequências
Impacto positivo: redução de latência e melhor experiência para os usuários.

## Notas
Revisar decisão em 90 dias.
`;

    const output = validateAdrForReview(invalidAdr);

    expect(output.approved).toBe(false);
    expect(output.feedback).toContain("impactos positivos e negativos");
  });
});
