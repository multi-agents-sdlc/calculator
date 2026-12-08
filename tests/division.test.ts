import { describe, expect, it } from 'vitest';

import {
  DivisionByZeroError,
  MAX_DIVISION_SCALE,
  divide,
  parseDecimal,
  type CalculationResult,
} from '../src/index.js';
import { captureError } from './helpers/capture-error.js';

function expectResult(result: CalculationResult, formatted: string, isInteger: boolean): void {
  expect(result.formatted).toBe(formatted);
  expect(result.isInteger).toBe(isInteger);
}

describe('divisão', () => {
  it('divide inteiros com resultado decimal (10 ÷ 4 = 2,5)', () => {
    const result = divide('10', '4');

    expectResult(result, '2.5', false);
    expect(result.value).toEqual({ coefficient: 25n, scale: 1 });
  });

  it('apresenta como inteiro o resultado inteiro (10 ÷ 2 = 5)', () => {
    const result = divide('10', '2');

    expectResult(result, '5', true);
    expect(result.value).toEqual({ coefficient: 5n, scale: 0 });
    expect(result.formatted).not.toContain('.');
  });

  it('divide decimais exatamente (2,5 ÷ 0,5 = 5; 0,1 ÷ 0,2 = 0,5)', () => {
    expectResult(divide('2,5', '0,5'), '5', true);
    expectResult(divide('0,1', '0,2'), '0.5', false);
    expectResult(divide('1', '8'), '0.125', false);
  });

  it('aplica a regra de sinais (-10 ÷ 4 = -2,5; -10 ÷ -4 = 2,5)', () => {
    expectResult(divide('-10', '4'), '-2.5', false);
    expectResult(divide('10', '-4'), '-2.5', false);
    expectResult(divide('-10', '-4'), '2.5', false);
  });

  it('devolve zero canónico quando o dividendo é zero (0 ÷ 5 = 0)', () => {
    const result = divide('0', '5');

    expectResult(result, '0', true);
    expect(result.value.coefficient).toBe(0n);
  });

  it('arredonda dízimas para a precisão máxima configurada (1 ÷ 3)', () => {
    const result = divide('1', '3');

    expect(result.isInteger).toBe(false);
    expect(result.value.scale).toBe(MAX_DIVISION_SCALE);
    expect(result.formatted).toBe('0.33333333333333333333');
  });

  it('arredonda às metades para cima (2 ÷ 3)', () => {
    expect(divide('2', '3').formatted).toBe('0.66666666666666666667');
  });

  it('rejeita a divisão por zero com erro tipado, sem devolver resultado numérico', () => {
    const error = captureError(() => divide('10', '0'));

    expect(error).toBeInstanceOf(DivisionByZeroError);
    expect(error).toBeInstanceOf(Error);
    expect((error as DivisionByZeroError).code).toBe('DIVISION_BY_ZERO');
    expect((error as Error).message).toMatch(/divisão por zero/i);
    // Nenhum resultado é produzido: o erro não transporta valor calculado.
    expect(error).not.toHaveProperty('value');
    expect(error).not.toHaveProperty('formatted');
  });

  it('deteta o divisor zero em qualquer representação ("0", "0,0", "-0", "0.000")', () => {
    for (const divisor of ['0', '0,0', '-0', '0.000', '-0.00']) {
      expect(() => divide('10', divisor), `divisor "${divisor}"`).toThrow(DivisionByZeroError);
    }
  });

  it('deteta a divisão por zero também com operandos numéricos (10 ÷ 0)', () => {
    expect(() => divide(10, 0)).toThrow(DivisionByZeroError);
    expect(() => divide(0, 0)).toThrow(DivisionByZeroError);
  });

  it('não termina de forma anómala: o erro é capturável e a execução continua', () => {
    const failures = ['0', '1', '0'].map((divisor) => {
      try {
        divide('12', divisor);
        return null;
      } catch (error) {
        return error instanceof DivisionByZeroError ? error.code : 'erro-inesperado';
      }
    });

    expect(failures).toEqual(['DIVISION_BY_ZERO', null, 'DIVISION_BY_ZERO']);
    // A instância está disponível para inspeção após o erro.
    expect(parseDecimal('10').coefficient).toBe(10n);
  });
});
