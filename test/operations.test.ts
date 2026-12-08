import { describe, expect, it } from 'vitest';

import { CalculationError, calculate } from '../src/domain/operations.js';

describe('calculate', () => {
  it('executa as quatro operações', () => {
    expect(calculate('add', 2, 3)).toBe(5);
    expect(calculate('subtract', 7, 2)).toBe(5);
    expect(calculate('multiply', 4, 2.5)).toBe(10);
    expect(calculate('divide', 10, 4)).toBe(2.5);
  });

  it('lança erro de domínio ao dividir por zero', () => {
    expect(() => calculate('divide', 10, 0)).toThrow(CalculationError);
    try {
      calculate('divide', 10, 0);
    } catch (error) {
      expect(error).toBeInstanceOf(CalculationError);
      expect((error as CalculationError).code).toBe('DIVISION_BY_ZERO');
    }
  });

  it('rejeita operandos não finitos', () => {
    expect(() => calculate('add', Number.NaN, 1)).toThrow(CalculationError);
    expect(() => calculate('add', 1, Number.POSITIVE_INFINITY)).toThrow(CalculationError);
  });
});
