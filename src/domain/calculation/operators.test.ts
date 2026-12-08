import { describe, expect, it } from "vitest";
import { OPERATORS, normalizeOperator, OPERATOR_SYMBOLS, SUPPORTED_OPERATOR_SYMBOLS } from "./operators";

describe("normalizeOperator", () => {
  it("aceita os símbolos canónicos", () => {
    expect(normalizeOperator("+")).toBe("add");
    expect(normalizeOperator("−")).toBe("subtract");
    expect(normalizeOperator("×")).toBe("multiply");
    expect(normalizeOperator("÷")).toBe("divide");
  });

  it("aceita as variantes ASCII do teclado", () => {
    expect(normalizeOperator("-")).toBe("subtract");
    expect(normalizeOperator("*")).toBe("multiply");
    expect(normalizeOperator("/")).toBe("divide");
  });

  it("aceita os identificadores internos e espaços envolventes", () => {
    expect(normalizeOperator(" add ")).toBe("add");
    expect(normalizeOperator("divide")).toBe("divide");
    expect(normalizeOperator(" + ")).toBe("add");
  });

  it("rejeita operadores fora do conjunto suportado", () => {
    for (const raw of ["%", "^", "**", "//", "+-", "potencia", "", "   ", null, undefined, 5, {}]) {
      expect(normalizeOperator(raw)).toBeNull();
    }
  });
});

describe("catálogo de operadores", () => {
  it("expõe exatamente os quatro operadores suportados", () => {
    expect([...OPERATORS]).toEqual(["add", "subtract", "multiply", "divide"]);
  });

  it("tem símbolo canónico para cada operador", () => {
    expect(OPERATORS.map((operator) => OPERATOR_SYMBOLS[operator])).toEqual(["+", "−", "×", "÷"]);
  });

  it("documenta os símbolos aceites numa mensagem estável", () => {
    expect(SUPPORTED_OPERATOR_SYMBOLS).toBe("+, −, ×, ÷");
  });
});
