import { describe, expect, it } from "vitest";

import {
  DEFAULT_DECIMAL_PRECISION,
  formatDecimal,
  normalizeDecimal,
} from "../decimal";

describe("normalizeDecimal", () => {
  it("remove artefactos de vírgula flutuante na soma de decimais", () => {
    expect(normalizeDecimal(0.1 + 0.2)).toBe(0.3);
  });

  it("remove artefactos de vírgula flutuante no produto de decimais", () => {
    expect(normalizeDecimal(0.1 * 0.2)).toBe(0.02);
  });

  it("arredonda à precisão decimal definida pelo produto", () => {
    expect(normalizeDecimal(1 / 3)).toBe(0.3333333333);
    expect(normalizeDecimal(2 / 3)).toBe(0.6666666667);
  });

  it("respeita precisão explícita", () => {
    expect(normalizeDecimal(1 / 3, 2)).toBe(0.33);
    expect(normalizeDecimal(1.23456, 2)).toBe(1.23);
    expect(normalizeDecimal(1.239, 2)).toBe(1.24);
    expect(normalizeDecimal(1.23456, 0)).toBe(1);
  });

  it("normaliza zero negativo para zero", () => {
    expect(Object.is(normalizeDecimal(-0, DEFAULT_DECIMAL_PRECISION), 0)).toBe(true);
    expect(Object.is(normalizeDecimal(-0.0000000000001), 0)).toBe(true);
  });

  it("preserva valores não finitos sem alterar", () => {
    expect(normalizeDecimal(Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY);
    expect(Number.isNaN(normalizeDecimal(Number.NaN))).toBe(true);
  });
});

describe("formatDecimal", () => {
  it("não mostra casas decimais supérfluas", () => {
    expect(formatDecimal(4)).toBe("4");
    expect(formatDecimal(4.0)).toBe("4");
    expect(formatDecimal(6.00000000001)).toBe("6");
  });

  it("mostra decimais relevantes", () => {
    expect(formatDecimal(0.3)).toBe("0.3");
    expect(formatDecimal(-7.5)).toBe("-7.5");
    expect(formatDecimal(0.02)).toBe("0.02");
  });

  it("apresenta dízimas de forma consistente com a precisão", () => {
    expect(formatDecimal(1 / 3)).toBe("0.3333333333");
    expect(formatDecimal(1 / 3, 4)).toBe("0.3333");
    expect(formatDecimal(9 / 2)).toBe("4.5");
  });

  it("apresenta zero (incluindo zero negativo) como 0", () => {
    expect(formatDecimal(0)).toBe("0");
    expect(formatDecimal(-0)).toBe("0");
  });

  it("preserva a parte inteira quando arredonda para um inteiro", () => {
    expect(formatDecimal(1000)).toBe("1000");
    expect(formatDecimal(1234.5)).toBe("1234.5");
  });
});
