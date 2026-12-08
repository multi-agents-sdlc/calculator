import { describe, expect, it } from "vitest";
import { decimalFromParts } from "./decimal";
import { MAX_OPERAND_LENGTH, parseOperand } from "./operand";
import type { CalculationErrorCode } from "./errors";

describe("parseOperand", () => {
  it("converte inteiros sem parte decimal", () => {
    expect(parseOperand("2")).toEqual({ ok: true, value: decimalFromParts(2n, 0) });
    expect(parseOperand("3")).toEqual({ ok: true, value: decimalFromParts(3n, 0) });
    expect(parseOperand("007")).toEqual({ ok: true, value: decimalFromParts(7n, 0) });
  });

  it("converte decimais com vírgula e com ponto", () => {
    expect(parseOperand("1,5")).toEqual({ ok: true, value: decimalFromParts(15n, 1) });
    expect(parseOperand("2.25")).toEqual({ ok: true, value: decimalFromParts(225n, 2) });
    expect(parseOperand("0,02")).toEqual({ ok: true, value: decimalFromParts(2n, 2) });
  });

  it("preserva a escala original do operando (zeros à direita incluídos)", () => {
    expect(parseOperand("2,50")).toEqual({ ok: true, value: decimalFromParts(250n, 2) });
  });

  it("aceita sinal positivo e negativo e preserva o sinal", () => {
    expect(parseOperand("-2")).toEqual({ ok: true, value: decimalFromParts(-2n, 0) });
    expect(parseOperand("+7")).toEqual({ ok: true, value: decimalFromParts(7n, 0) });
    expect(parseOperand("-1,25")).toEqual({ ok: true, value: decimalFromParts(-125n, 2) });
  });

  it("ignora espaços em volta do operando", () => {
    expect(parseOperand("  10  ")).toEqual({ ok: true, value: decimalFromParts(10n, 0) });
  });

  it("assinala o operando vazio", () => {
    for (const raw of [null, undefined, "", "   "]) {
      const result = parseOperand(raw, "A");
      expect(result).toMatchObject({ ok: false, code: "OPERAND_EMPTY", operand: "A" });
      expect(result).not.toHaveProperty("value");
    }
  });

  it("assinala operandos não numéricos", () => {
    for (const raw of ["abc", "12a", "1 000", "€5", "1e3", Number.NaN, 12]) {
      expect(parseOperand(raw)).toMatchObject({ ok: false, code: "OPERAND_NOT_NUMERIC" });
    }
  });

  it("assinala formatos inválidos com separadores mal usados", () => {
    for (const raw of ["1,2,3", "1.2.3", "1..2", "1,2.3", "1.", ",5", ".5", "--1", "+-1", "-"]) {
      expect(parseOperand(raw)).toMatchObject({ ok: false, code: "OPERAND_INVALID_FORMAT" });
    }
  });

  it("rejeita operandos acima do limite defensivo de comprimento", () => {
    const tooLong = "1".repeat(MAX_OPERAND_LENGTH + 1);
    expect(parseOperand(tooLong)).toMatchObject({ ok: false, code: "OPERAND_INVALID_FORMAT" });
    const limit = "1".repeat(MAX_OPERAND_LENGTH);
    expect(parseOperand(limit).ok).toBe(true);
  });

  it("identifica a posição do operando no erro", () => {
    const result = parseOperand("", "B");
    expect(result).toMatchObject({ ok: false, code: "OPERAND_EMPTY", operand: "B" });
  });

  it("devolve sempre o mesmo erro para o mesmo input inválido", () => {
    const first = parseOperand("1,2,3");
    const second = parseOperand("1,2,3");
    expect(first).toEqual(second);
    expect((first as { code: CalculationErrorCode }).code).toBe("OPERAND_INVALID_FORMAT");
  });

  it("devolve mensagens seguras e específicas por código", () => {
    const empty = parseOperand("");
    const notNumeric = parseOperand("abc");
    const invalidFormat = parseOperand("1.");
    expect(empty).toMatchObject({ message: expect.stringContaining("operando A") });
    expect(notNumeric).toMatchObject({ message: expect.stringContaining("número") });
    expect(invalidFormat).toMatchObject({ message: expect.stringContaining("formato inválido") });
  });
});
