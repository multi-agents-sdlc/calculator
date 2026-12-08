import { describe, expect, it } from "vitest";

import { calculate } from "../calculator";
import { CalculationError } from "../errors";
import { MULTIPLICATION, getOperation, multiply, operate } from "../operations";

describe("multiplicação — operação do núcleo", () => {
  it("está registada com o símbolo × e grafias alternativas", () => {
    expect(MULTIPLICATION.symbol).toBe("×");
    expect(getOperation("×")).toBe(MULTIPLICATION);
    expect(getOperation("*")).toBe(MULTIPLICATION);
  });

  it("multiplica um decimal por um inteiro (1.5 × 4 = 6)", () => {
    expect(multiply(1.5, 4)).toBe(6);
  });

  it("aplica a regra de sinal: negativo × negativo = positivo (-2.5 × -4 = 10)", () => {
    expect(multiply(-2.5, -4)).toBe(10);
  });

  it("aplica a regra de sinal: negativo × positivo = negativo (-3 × 2.5 = -7.5)", () => {
    expect(multiply(-3, 2.5)).toBe(-7.5);
    expect(multiply(2.5, -3)).toBe(-7.5);
  });

  it("devolve zero quando um dos operandos é zero (0 × 99.9 = 0)", () => {
    expect(multiply(0, 99.9)).toBe(0);
    expect(multiply(99.9, 0)).toBe(0);
    expect(Object.is(multiply(-0, 99.9), 0)).toBe(true);
  });

  it("multiplica decimais sem artefactos de vírgula flutuante (0.1 × 0.2 = 0.02)", () => {
    expect(multiply(0.1, 0.2)).toBe(0.02);
    expect(multiply(0.1, 0.2)).not.toBe(0.1 * 0.2);
  });

  it("normaliza produtos de decimais com múltiplas casas", () => {
    expect(multiply(1.1, 1.1)).toBe(1.21);
    expect(multiply(2.5, 2.5)).toBe(6.25);
    expect(multiply(-1.15, 10)).toBe(-11.5);
  });

  it("multiplica inteiros positivos e negativos", () => {
    expect(multiply(7, 6)).toBe(42);
    expect(multiply(-7, 6)).toBe(-42);
    expect(multiply(-7, -6)).toBe(42);
  });

  it("é acessível pelo contrato genérico de operações", () => {
    expect(operate(1.5, 4, "×")).toBe(6);
    expect(operate(0.1, 0.2, "*")).toBe(0.02);
  });

  it("respeita a precisão configurada", () => {
    expect(multiply(1, 1 / 3, 4)).toBe(0.3333);
    expect(multiply(1.23456, 1, 2)).toBe(1.23);
  });
});

describe("multiplicação — caso de uso calculate", () => {
  it("devolve resultado formatado numa única interação de confirmação", () => {
    const outcome = calculate({ left: "1.5", right: "4", operation: "×" });

    expect(outcome.ok).toBe(true);
    expect(outcome).toMatchObject({ ok: true, operation: "×", value: 6, formatted: "6" });
  });

  it("apresenta 10 para -2.5 × -4", () => {
    expect(calculate({ left: "-2.5", right: "-4", operation: "×" })).toMatchObject({
      ok: true,
      value: 10,
      formatted: "10",
    });
  });

  it("apresenta -7.5 para -3 × 2.5", () => {
    expect(calculate({ left: "-3", right: "2.5", operation: "×" })).toMatchObject({
      ok: true,
      value: -7.5,
      formatted: "-7.5",
    });
  });

  it("apresenta 0 para 0 × 99.9", () => {
    expect(calculate({ left: "0", right: "99.9", operation: "×" })).toMatchObject({
      ok: true,
      value: 0,
      formatted: "0",
    });
  });

  it("apresenta 0.02 para 0.1 × 0.2, sem artefactos de vírgula flutuante", () => {
    const outcome = calculate({ left: "0.1", right: "0.2", operation: "×" });

    expect(outcome).toMatchObject({ ok: true, value: 0.02, formatted: "0.02" });
  });

  it("aceita números já convertidos e vírgula como separador decimal", () => {
    expect(calculate({ left: 1.5, right: 4, operation: "×" })).toMatchObject({ ok: true, value: 6 });
    expect(calculate({ left: "1,5", right: "4", operation: "×" })).toMatchObject({
      ok: true,
      value: 6,
    });
  });

  it("não lança exceções em fluxo normal", () => {
    expect(() => calculate({ left: "", right: "4", operation: "×" })).not.toThrow();
  });
});

describe("multiplicação — erros de validação", () => {
  it("identifica o operando vazio e não executa a operação", () => {
    const outcome = calculate({ left: "abc", right: "4", operation: "×" });

    expect(outcome.ok).toBe(false);
    if (outcome.ok) throw new CalculationError({ code: "UNKNOWN_OPERATION", message: "esperado erro" });

    expect(outcome.error.code).toBe("INVALID_OPERAND");
    expect(outcome.error.operand).toBe("left");
    expect(outcome.error.message).toContain("primeiro operando");
    expect(outcome.error.message).toContain("abc");
    expect(outcome).not.toHaveProperty("value");
    expect(outcome).not.toHaveProperty("formatted");
  });

  it("identifica o segundo operando inválido", () => {
    const outcome = calculate({ left: "1.5", right: "  ", operation: "×" });

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;

    expect(outcome.error.code).toBe("INVALID_OPERAND");
    expect(outcome.error.operand).toBe("right");
    expect(outcome.error.message).toContain("segundo operando");
  });

  it("rejeita operandos não finitos", () => {
    const outcome = calculate({ left: Number.POSITIVE_INFINITY, right: 2, operation: "×" });

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;

    expect(outcome.error.code).toBe("INVALID_OPERAND");
    expect(outcome.error.operand).toBe("left");
  });

  it("rejeita operação desconhecida", () => {
    const outcome = calculate({ left: "1.5", right: "4", operation: "?" });

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;

    expect(outcome.error.code).toBe("UNKNOWN_OPERATION");
  });
});
