import { describe, expect, it } from 'vitest';

import { multiply, type CalculationResult } from '../src/index.js';

function expectResult(result: CalculationResult, formatted: string, isInteger: boolean): void {
  expect(result.formatted).toBe(formatted);
  expect(result.isInteger).toBe(isInteger);
}

describe('multiplicação', () => {
  it('multiplica inteiros (4 × 3 = 12)', () => {
    const result = multiply('4', '3');

    expectResult(result, '12', true);
    expect(result.value.coefficient).toBe(12n);
  });

  it('multiplica decimais sem erro de vírgula flutuante (0,1 × 0,2 = 0,02)', () => {
    const result = multiply('0,1', '0,2');

    expectResult(result, '0.02', false);
    // O equivalente em `number` produziria 0.020000000000000004.
    expect(result.formatted).not.toBe(String(0.1 * 0.2));
    expect(result.value).toEqual({ coefficient: 2n, scale: 2 });
  });

  it('multiplica decimais por inteiros e normaliza o resultado (2,5 × 4 = 10)', () => {
    expectResult(multiply('2,5', '4'), '10', true);
    expectResult(multiply('1,5', '1,5'), '2.25', false);
  });

  it('aplica a regra de sinais (-2 × 3 = -6; -2 × -3 = 6)', () => {
    expectResult(multiply('-2', '3'), '-6', true);
    expectResult(multiply('-2', '-3'), '6', true);
    expectResult(multiply('-0,5', '0,5'), '-0.25', false);
  });

  it('respeita a identidade do zero e do um (0 × 7 = 0; 7 × 1 = 7)', () => {
    expectResult(multiply('0', '7'), '0', true);
    expectResult(multiply('7', '0'), '0', true);
    expectResult(multiply('7', '1'), '7', true);
    expectResult(multiply('0', '-7'), '0', true);
  });

  it('é comutativa nos casos testados', () => {
    expect(multiply('0,1', '0,2').formatted).toBe(multiply('0,2', '0,1').formatted);
    expect(multiply('-2', '3').formatted).toBe(multiply('3', '-2').formatted);
  });

  it('mantém a precisão em inteiros grandes', () => {
    expectResult(multiply('999999999', '999999999'), '999999998000000001', true);
  });
});
