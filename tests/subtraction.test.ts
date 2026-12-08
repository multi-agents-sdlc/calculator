import { describe, expect, it } from 'vitest';

import { subtract, type CalculationResult } from '../src/index.js';

function expectResult(result: CalculationResult, formatted: string, isInteger: boolean): void {
  expect(result.formatted).toBe(formatted);
  expect(result.isInteger).toBe(isInteger);
}

describe('subtração', () => {
  it('devolve resultado negativo com o sinal preservado (3 - 5 = -2)', () => {
    const result = subtract('3', '5');

    expectResult(result, '-2', true);
    expect(result.value.coefficient).toBe(-2n);
  });

  it('não deixa parte decimal residual (10,5 - 0,5 = 10)', () => {
    const result = subtract('10,5', '0,5');

    expectResult(result, '10', true);
    expect(result.formatted).not.toContain('.');
    expect(result.value).toEqual({ coefficient: 10n, scale: 0 });
  });

  it('subtrai decimais exatamente (0,3 - 0,1 = 0,2)', () => {
    expectResult(subtract('0,3', '0,1'), '0.2', false);
  });

  it('devolve zero canónico em vez de -0 (2 - 2 = 0)', () => {
    const result = subtract('2', '2');

    expectResult(result, '0', true);
    expect(result.value.coefficient).toBe(0n);
  });

  it('respeita a identidade do zero (7 - 0 = 7; 0 - 7 = -7)', () => {
    expectResult(subtract('7', '0'), '7', true);
    expectResult(subtract('0', '7'), '-7', true);
    expectResult(subtract('0', '0'), '0', true);
  });

  it('lida com operandos negativos (-1 - -4 = 3; -1,5 - 1,5 = -3)', () => {
    expectResult(subtract('-1', '-4'), '3', true);
    expectResult(subtract('-1,5', '1,5'), '-3', true);
  });

  it('mantém a precisão em inteiros grandes', () => {
    expectResult(subtract('1000000000000000001', '2'), '999999999999999999', true);
  });

  it('é determinística quando executada duas vezes com os mesmos operandos', () => {
    expect(subtract('10,5', '0,5').formatted).toBe(subtract('10,5', '0,5').formatted);
  });
});
