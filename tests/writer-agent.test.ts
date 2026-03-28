import { describe, expect, it, vi } from "vitest";
import {
  generateWriterAdr,
  normalizeAdrMarkdown,
} from "../src/mastra/agents/writer-agent";

function expectExpandedAdrShape(markdown: string): void {
  expect(markdown).toMatch(/^# .+/m);
  expect(markdown).toContain("**Status**: Proposto");
  expect(markdown).toContain("## Contexto");
  expect(markdown).toContain("## Decisão");
  expect(markdown).toContain("## Alternativas Consideradas");
  expect(markdown).toContain("## Consequências");
  expect(markdown).toContain("## Notas");
}

describe("WriterAgent", () => {
  it("output contém as 7 seções obrigatórias", () => {
    const normalized = normalizeAdrMarkdown(`
# Escolha de Banco de Dados
**Status**: Rascunho
## Contexto
Aplicação precisa escalar.
## Decisão
Usar Postgres.
## Alternativas Consideradas
MySQL.
## Consequências
Mais robustez.
## Notas
Revisar em 6 meses.
    `);

    expectExpandedAdrShape(normalized);
  });

  it("Status é sempre Proposto independente do contexto", () => {
    const normalized = normalizeAdrMarkdown(`
# Título qualquer
**Status**: Rejeitado
## Contexto
Texto
## Decisão
Texto
## Alternativas Consideradas
Texto
## Consequências
Texto
## Notas
Texto
    `);

    expect(normalized).toContain("**Status**: Proposto");
    expect(normalized).not.toContain("**Status**: Rejeitado");
  });

  it("contexto completo gera ADR com seções preenchidas", async () => {
    const mockedGenerate = vi.fn().mockResolvedValue({
      text: `
# ADR: Adoção de Cache Distribuído
**Status**: Proposto
## Contexto
Há alta latência em leituras frequentes.
## Decisão
Adotar Redis como cache distribuído.
## Alternativas Consideradas
1. Cache local em memória.
2. Manter somente banco relacional.
## Consequências
Melhor latência, porém maior complexidade operacional.
## Notas
Iniciar piloto em um serviço crítico.
      `,
    });

    const adr = await generateWriterAdr({
      accumulatedContext: "Contexto completo",
      generate: mockedGenerate,
    });

    expectExpandedAdrShape(adr);
    expect(adr).not.toContain("Não informado");
  });

  it("contexto incompleto resulta em Não informado na seção ausente", async () => {
    const mockedGenerate = vi.fn().mockResolvedValue({
      text: `
# ADR: Estratégia de API
**Status**: Proposto
## Contexto
Precisamos padronizar integração entre serviços.
## Decisão
Adotar API REST com versionamento por URL.
## Consequências
Melhor previsibilidade para consumidores.
## Notas
Reavaliar após 3 meses.
      `,
    });

    const adr = await generateWriterAdr({
      accumulatedContext: "Contexto sem alternativas",
      generate: mockedGenerate,
    });

    expectExpandedAdrShape(adr);
    expect(adr).toMatch(/## Alternativas Consideradas\nNão informado/m);
  });
});
