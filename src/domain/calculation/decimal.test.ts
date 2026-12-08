import { describe, expect, it } from "vitest";
import { decimalFromParts, equalsDecimal, formatDecimal, isIntegerDecimal, normalizeDecimal } from "./decimal";
import { parseOperand } from "./operand";

function formatOf(text: string): string {
  const parsed = parseOperand(text);
  if (!parsed.ok) throw new Error(`Operando inválido no teste: ${text}`);
  return formatDecimal(parsed.value);
}

describe("decimalFromParts", () => {
  it("rejeita escalas inválidas", () => {
    expect(() => decimalFromParts(1n, -1)).toThrow(RangeError);
    expect(() => decimalFromParts(1n, 1.5)).toThrow(RangeError);
    expect(() => decimalFromParts(1n, Number.NaN)).toThrow(RangeError);
  });
});

describe("formatDecimal", () => {
  it("apresenta inteiros sem separador decimal", () => {
    expect(formatDecimal(decimalFromParts(5n, 0))).toBe("5");
    expect(formatDecimal(decimalFromParts(-2n, 0))).toBe("-2");
    expect(formatDecimal(decimalFromParts(0n, 0))).toBe("0");
    expect(formatDecimal(decimalFromParts(12n, 0))).toBe("12");
  });

  it("apresenta decimais com vírgula", () => {
    expect(formatDecimal(decimalFromParts(375n, 2))).toBe("3,75");
    expect(formatDecimal(decimalFromParts(2n, 2))).toBe("0,02");
    expect(formatDecimal(decimalFromParts(1n, 4))).toBe("0,0001");
    expect(formatDecimal(decimalFromParts(-25n, 1))).toBe("-2,5");
  });

  it("remove zeros à direita supérfluos", () => {
    expect(formatDecimal(decimalFromParts(250n, 2))).toBe("2,5");
    expect(formatDecimal(decimalFromParts(100n, 1))).toBe("10");
    expect(formatDecimal(decimalFromParts(1000n, 3))).toBe("1");
    expect(formatDecimal(decimalFromParts(0n, 3))).toBe("0");
  });

  it("não introduz separador de milhares", () => {
    expect(formatDecimal(decimalFromParts(1234567n, 0))).toBe("1234567");
  });
});

describe("normalizeDecimal / isIntegerDecimal / equalsDecimal", () => {
  it("normaliza zeros à direita sem alterar o valor", () => {
    expect(normalizeDecimal(decimalFromParts(250n, 2))).toEqual(decimalFromParts(25n, 1));
    expect(normalizeDecimal(decimalFromParts(0n, 5))).toEqual(decimalFromParts(0n, 0));
  });

  it("reconhece resultados inteiros", () => {
    expect(isIntegerDecimal(decimalFromParts(100n, 1))).toBe(true);
    expect(isIntegerDecimal(decimalFromParts(375n, 2))).toBe(false);
    expect(isIntegerDecimal(decimalFromParts(0n, 0))).toBe(true);
  });

  it("compara por valor e não por representação", () => {
    expect(equalsDecimal(decimalFromParts(250n, 2), decimalFromParts(25n, 1))).toBe(true);
    expect(equalsDecimal(decimalFromParts(25n, 1), decimalFromParts(26n, 1))).toBe(false);
  });
});

describe("parseOperand + formatDecimal (texto canónico apresentado)", () => {
  it("apresenta o operando sem zeros à direita supérfluos", () => {
    expect(formatOf("2,50")).toBe("2,5");
    expect(formatOf("1.5")).toBe("1,5");
    expect(formatOf("-2")).toBe("-2");
    expect(formatOf("10,50")).toBe("10,5");
    expect(formatOf("007")).toBe("7");
    expect(formatOf("-0")).toBe("0");
  });
});
