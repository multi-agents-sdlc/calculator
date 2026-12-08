import { describe, expect, it } from "vitest";

import {
  addDecimals,
  decimalFromParts,
  divideDecimals,
  DivisionByZeroError,
  equalsDecimal,
  formatDecimal,
  MAX_RESULT_DECIMAL_PLACES,
  multiplyDecimals,
  subtractDecimals,
  ZERO,
} from "../src/domain/decimal";

const decimal = (unscaled: bigint, scale: number) => decimalFromParts(unscaled, scale);

describe("decimal", () => {
  it("normaliza zeros à direita e o zero", () => {
    expect(equalsDecimal(decimal(40n, 1), decimal(4n, 0))).toBe(true);
    expect(equalsDecimal(decimal(0n, 3), ZERO)).toBe(true);
  });

  it("soma decimais sem artefactos de vírgula flutuante", () => {
    expect(formatDecimal(addDecimals(decimal(1n, 1), decimal(2n, 1)))).toBe("0.3");
    expect(formatDecimal(addDecimals(decimal(1n, 1), decimal(2n, 1)))).not.toBe("0.30000000000000004");
  });

  it("subtrai decimais e permite resultado negativo", () => {
    expect(formatDecimal(subtractDecimals(decimal(75n, 1), decimal(25n, 1)))).toBe("5");
    expect(formatDecimal(subtractDecimals(decimal(25n, 1), decimal(-75n, 1)))).toBe("10");
  });

  it("multiplica decimais e negativos", () => {
    expect(formatDecimal(multiplyDecimals(decimal(15n, 1), decimal(4n, 0)))).toBe("6");
    expect(formatDecimal(multiplyDecimals(decimal(-25n, 1), decimal(-4n, 0)))).toBe("10");
    expect(formatDecimal(multiplyDecimals(decimal(15n, 1), decimal(15n, 1)))).toBe("2.25");
  });

  it("divide com resultado exato ou arredondado à precisão do produto", () => {
    expect(formatDecimal(divideDecimals(decimal(9n, 0), decimal(2n, 0)))).toBe("4.5");
    expect(formatDecimal(divideDecimals(decimal(1n, 0), decimal(3n, 0)))).toBe("0.3333333333");
    expect(formatDecimal(divideDecimals(decimal(2n, 0), decimal(3n, 0)))).toBe("0.6666666667");
    expect(MAX_RESULT_DECIMAL_PLACES).toBe(10);
  });

  it("respeita precisão decimal explícita", () => {
    expect(formatDecimal(divideDecimals(decimal(1n, 0), decimal(3n, 0), 2))).toBe("0.33");
  });

  it("lança erro na divisão por zero", () => {
    expect(() => divideDecimals(decimal(9n, 0), ZERO)).toThrowError(DivisionByZeroError);
    expect(() => divideDecimals(decimal(9n, 0), decimal(0n, 2))).toThrowError("Divisão por zero");
  });

  it("formata inteiros sem casas decimais", () => {
    expect(formatDecimal(decimal(4n, 0))).toBe("4");
    expect(formatDecimal(decimal(40n, 1))).toBe("4");
    expect(formatDecimal(decimal(-40n, 1))).toBe("-4");
    expect(formatDecimal(decimal(1005n, 3))).toBe("1.005");
    expect(formatDecimal(ZERO)).toBe("0");
  });
});
