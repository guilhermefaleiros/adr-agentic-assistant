import { describe, expect, it, vi } from "vitest";
import { executeAdrGenerationLoop } from "../src/mastra/workflows/adr-generation-workflow";

describe("AdrGenerationWorkflow", () => {
  it("revisionCycle incrementa corretamente entre ciclos", async () => {
    const writerExecutor = vi
      .fn()
      .mockResolvedValueOnce("# ADR v1")
      .mockResolvedValueOnce("# ADR v2");
    const reviewerExecutor = vi
      .fn()
      .mockResolvedValueOnce({ approved: false, feedback: "Ajustar consequências." })
      .mockResolvedValueOnce({ approved: true, feedback: "Aprovado." });

    const result = await executeAdrGenerationLoop({
      accumulatedContext: "Contexto de teste",
      writerExecutor,
      reviewerExecutor,
    });

    expect(result.revisionCycle).toBe(1);
    expect(result.adr).toBe("# ADR v2");
  });

  it("fluxo aprovado na 1a revisão retorna ADR imediatamente", async () => {
    const writerExecutor = vi.fn().mockResolvedValue("# ADR aprovado");
    const reviewerExecutor = vi.fn().mockResolvedValue({
      approved: true,
      feedback: "Aprovado.",
    });

    const result = await executeAdrGenerationLoop({
      accumulatedContext: "Contexto completo",
      writerExecutor,
      reviewerExecutor,
    });

    expect(result.adr).toBe("# ADR aprovado");
    expect(result.revisionCycle).toBe(0);
    expect(writerExecutor).toHaveBeenCalledTimes(1);
    expect(reviewerExecutor).toHaveBeenCalledTimes(1);
  });

  it("fluxo aprovado na 2a tentativa envia feedback ao escritor", async () => {
    const writerExecutor = vi
      .fn()
      .mockResolvedValueOnce("# ADR primeira versão")
      .mockResolvedValueOnce("# ADR revisado");
    const reviewerExecutor = vi
      .fn()
      .mockResolvedValueOnce({
        approved: false,
        feedback: "Incluir mais detalhes em Alternativas Consideradas.",
      })
      .mockResolvedValueOnce({ approved: true, feedback: "Aprovado." });

    const result = await executeAdrGenerationLoop({
      accumulatedContext: "Contexto arquitetural",
      writerExecutor,
      reviewerExecutor,
    });

    expect(result.adr).toBe("# ADR revisado");
    expect(result.revisionCycle).toBe(1);
    expect(writerExecutor).toHaveBeenCalledTimes(2);
    expect(writerExecutor.mock.calls[1][0]).toContain(
      "Incluir mais detalhes em Alternativas Consideradas."
    );
  });

  it("duas reprovações retornam último rascunho sem exceção", async () => {
    const writerExecutor = vi
      .fn()
      .mockResolvedValueOnce("# ADR v1")
      .mockResolvedValueOnce("# ADR v2")
      .mockResolvedValueOnce("# ADR v3");
    const reviewerExecutor = vi
      .fn()
      .mockResolvedValueOnce({ approved: false, feedback: "Ajuste 1" })
      .mockResolvedValueOnce({ approved: false, feedback: "Ajuste 2" })
      .mockResolvedValueOnce({ approved: false, feedback: "Ajuste 3" });

    const result = await executeAdrGenerationLoop({
      accumulatedContext: "Contexto incompleto",
      writerExecutor,
      reviewerExecutor,
    });

    expect(result.revisionCycle).toBe(2);
    expect(result.adr).toBe("# ADR v3");
    expect(result.adr.length).toBeGreaterThan(0);
  });
});
