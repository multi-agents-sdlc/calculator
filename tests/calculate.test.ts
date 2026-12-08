import { describe, expect, it } from "vitest";

import {
  calculate,
  DIVISION_BY_ZERO_MESSAGE,
  type CalculationResult,
} from "../src/application/calculate";

function expectSuccess(result: CalculationResult) {
  expect(result.ok).toBe(true);

  if (!result.ok) {
    throw new Error(`esperava sucesso, recebi erro ${result.error.code}: ${result.error.message}`);
  }

  return result;
}

function expectFailure(result: CalculationResult) {
  expect(result.ok).toBe(false);

  if (result.ok) {
    throw new Error(`esperava erro, recebi resultado ${result.formatted}`);
  }

  return result.error;
}

describe("calculate", () => {
  it("2 + 3 = 5", () => {
    const result = expectSuccess(calculate({ operandA: "2", operandB: "3", operation: "+" }));
    expect(result.formatted).toBe("5");
    expect(result.operation).toBe("+");
  });

  it("7.5 - 2.5 = 5", () => {
    expect(expectSuccess(calculate({ operandA: "7.5", operandB: "2.5", operation: "-" })).formatted).toBe("5");
  });

  it("1.5 × 4 = 6", () => {
    expect(expectSuccess(calculate({ operandA: "1.5", operandB: "4", operation: "×" })).formatted).toBe("6");
  });

  it("9 ÷ 2 = 4.5", () => {
    expect(expectSuccess(calculate({ operandA: "9", operandB: "2", operation: "÷" })).formatted).toBe("4.5");
  });

  it("aceita operandos negativos", () => {
    expect(expectSuccess(calculate({ operandA: "-3", operandB: "5", operation: "+" })).formatted).toBe("2");
    expect(expectSuccess(calculate({ operandA: "-2.5", operandB: "-4", operation: "×" })).formatted).toBe("10");
  });

  it("0.1 + 0.2 = 0.3 sem artefactos de vírgula flutuante", () => {
    expect(expectSuccess(calculate({ operandA: "0.1", operandB: "0.2", operation: "+" })).formatted).toBe("0.3");
  });

  it("apresenta inteiros sem casas decimais supérfluas", () => {
    expect(expectSuccess(calculate({ operandA: "2.0", operandB: "2.0", operation: "+" })).formatted).toBe("4");
    expect(expectSuccess(calculate({ operandA: "8", operandB: "2", operation: "÷" })).formatted).toBe("4");
  });

  it("arredonda dízimas à precisão decimal do produto", () => {
    expect(expectSuccess(calculate({ operandA: "1", operandB: "3", operation: "÷" })).formatted).toBe("0.3333333333");
    expect(
      expectSuccess(calculate({ operandA: "1", operandB: "3", operation: "÷" }, { decimalPlaces: 4 })).formatted,
    ).toBe("0.3333");
  });

  it("devolve erro estável na divisão por zero, sem resultado", () => {
    const error = expectFailure(calculate({ operandA: "9", operandB: "0", operation: "÷" }));
    expect(error.code).toBe("DIVISION_BY_ZERO");
    expect(error.message).toBe(DIVISION_BY_ZERO_MESSAGE);
    expect(error.message).toBe("Divisão por zero");
    expect(error.field).toBe("operandB");
  });

  it("devolve erro estável na divisão por zero escrito como decimal", () => {
    expect(expectFailure(calculate({ operandA: "9", operandB: "0.0", operation: "÷" })).code).toBe("DIVISION_BY_ZERO");
  });

  it("identifica o operando A vazio e não executa o cálculo", () => {
    const error = expectFailure(calculate({ operandA: "", operandB: "3", operation: "+" }));
    expect(error.code).toBe("INVALID_OPERAND");
    expect(error.field).toBe("operandA");
    expect(error.slot).toBe("A");
    expect(error.message).toContain("Operando A");
  });

  it("identifica o operando B não numérico e não executa o cálculo", () => {
    const error = expectFailure(calculate({ operandA: "2", operandB: "abc", operation: "+" }));
    expect(error.code).toBe("INVALID_OPERAND");
    expect(error.field).toBe("operandB");
    expect(error.slot).toBe("B");
    expect(error.reason).toBe("NOT_A_NUMBER");
    expect(error.message).toContain("Operando B");
  });

  it("sinaliza formato numérico inválido quando existem múltiplos separadores", () => {
    const error = expectFailure(calculate({ operandA: "1.2.3", operandB: "3", operation: "+" }));
    expect(error.code).toBe("INVALID_OPERAND");
    expect(error.field).toBe("operandA");
    expect(error.reason).toBe("MULTIPLE_SEPARATORS");
    expect(error.message).toContain("formato numérico inválido");
  });

  it("prossegue o cálculo com operandos rodeados de espaços", () => {
    expect(expectSuccess(calculate({ operandA: " 7 ", operandB: " 3 ", operation: "+" })).formatted).toBe("10");
  });

  it("aceita vírgula como separador decimal", () => {
    expect(expectSuccess(calculate({ operandA: "1,5", operandB: "4", operation: "×" })).formatted).toBe("6");
  });

  it("respeita os aliases de operação usados na interface", () => {
    expect(expectSuccess(calculate({ operandA: "5", operandB: "3", operation: "*" })).formatted).toBe("15");
    expect(expectSuccess(calculate({ operandA: "6", operandB: "3", operation: "/" })).formatted).toBe("2");
  });

  it("rejeita operação desconhecida", () => {
    const error = expectFailure(calculate({ operandA: "2", operandB: "3", operation: "" }));
    expect(error.code).toBe("UNKNOWN_OPERATION");
    expect(error.field).toBe("operation");
    expect(error.message).toContain("Operação inválida");
  });

  it("valida o operando A antes do operando B", () => {
    const error = expectFailure(calculate({ operandA: "", operandB: "abc", operation: "+" }));
    expect(error.field).toBe("operandA");
  });
});
