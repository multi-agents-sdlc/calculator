import { describe, expect, it } from "vitest";

import { formatDecimal } from "../src/domain/decimal";
import { DECIMAL_SEPARATOR_POLICY, OPERAND_HELP_TEXT, parseOperand } from "../src/domain/operand";

function expectParseOk(raw: string, slot: "A" | "B" = "A") {
  const result = parseOperand(raw, slot);
  expect(result.ok, `esperava que "${raw}" fosse válido`).toBe(true);

  if (!result.ok) {
    throw new Error(`operando "${raw}" deveria ser válido`);
  }

  return result;
}

function expectParseError(raw: string, slot: "A" | "B" = "A") {
  const result = parseOperand(raw, slot);
  expect(result.ok, `esperava que "${raw}" fosse inválido`).toBe(false);

  if (result.ok) {
    throw new Error(`operando "${raw}" deveria ser inválido`);
  }

  return result.error;
}

describe("parseOperand", () => {
  it("converte inteiros, decimais e negativos", () => {
    expect(formatDecimal(expectParseOk("2").value)).toBe("2");
    expect(formatDecimal(expectParseOk("7.5").value)).toBe("7.5");
    expect(formatDecimal(expectParseOk("-3").value)).toBe("-3");
    expect(formatDecimal(expectParseOk("-2.5").value)).toBe("-2.5");
    expect(formatDecimal(expectParseOk("0.1").value)).toBe("0.1");
  });

  it("aceita vírgula como separador decimal e normaliza para ponto", () => {
    const result = expectParseOk("7,5");
    expect("normalized" in result ? result.normalized : "").toBe("7.5");
    expect(formatDecimal(result.value)).toBe("7.5");
  });

  it("normaliza espaços em branco nas extremidades", () => {
    const result = expectParseOk(" 7 ");
    expect(result.normalized).toBe("7");
    expect(formatDecimal(result.value)).toBe("7");
  });

  it("rejeita operando vazio ou só com espaços identificando o operando", () => {
    const emptyA = expectParseError("", "A");
    expect(emptyA.code).toBe("EMPTY");
    expect(emptyA.slot).toBe("A");
    expect(emptyA.message).toContain("Operando A");
    expect(emptyA.message.toLowerCase()).toContain("vazio");

    const spacesB = expectParseError("   ", "B");
    expect(spacesB.code).toBe("EMPTY");
    expect(spacesB.message).toContain("Operando B");
  });

  it("rejeita caracteres não numéricos identificando o operando", () => {
    const error = expectParseError("abc", "B");
    expect(error.code).toBe("NOT_A_NUMBER");
    expect(error.message).toContain("Operando B");
    expect(error.message).toContain("abc");

    expectParseError("12a");
    expectParseError("1,2,3");
    expectParseError("Infinity");
    expectParseError("NaN");
    expectParseError("0x10");
    expectParseError("1e5");
  });

  it("rejeita múltiplos separadores decimais como formato inválido", () => {
    const error = expectParseError("1.2.3", "A");
    expect(error.code).toBe("MULTIPLE_SEPARATORS");
    expect(error.message).toContain("Operando A");
    expect(error.message).toContain("formato numérico inválido");

    expectParseError("-1,2.3");
  });

  it("rejeita separador decimal sem dígitos", () => {
    expect(expectParseError("7.").code).toBe("NOT_A_NUMBER");
    expect(expectParseError(".").code).toBe("NOT_A_NUMBER");
    expect(expectParseError("-").code).toBe("NOT_A_NUMBER");
  });

  it("documenta a política de separador decimal e o texto de ajuda", () => {
    expect(DECIMAL_SEPARATOR_POLICY.acceptedSeparators).toEqual([".", ","]);
    expect(DECIMAL_SEPARATOR_POLICY.maxPerNumber).toBe(1);
    expect(OPERAND_HELP_TEXT).toContain("ponto (.)");
    expect(OPERAND_HELP_TEXT).toContain("vírgula (,)");
  });
});
