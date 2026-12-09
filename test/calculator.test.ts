import { describe, expect, it } from 'vitest';

import { calculate, roundResult, type Operation } from '../src/calculator.js';

function valueOf(operation: Operation, left: number, right: number): number {
  const result = calculate(operation, left, right);

  expect(result.ok).toBe(true);

  if (!result.ok) {
    throw new Error(`Esperado sucesso, recebido ${result.code}`);
  }

  return result.value;
}

describe('calculate', () => {
  it('soma dois numeros validos', () => {
    expect(valueOf('add', 2, 3)).toBe(5);
    expect(valueOf('add', -7, 4)).toBe(-3);
  });

  it('subtrai dois numeros validos', () => {
    expect(valueOf('subtract', 10, 4)).toBe(6);
    expect(valueOf('subtract', 4, 10)).toBe(-6);
  });

  it('multiplica dois numeros validos', () => {
    expect(valueOf('multiply', 6, 7)).toBe(42);
    expect(valueOf('multiply', -6, 7)).toBe(-42);
    expect(valueOf('multiply', 0, 7)).toBe(0);
  });

  it('divide dois numeros validos', () => {
    expect(valueOf('divide', 9, 3)).toBe(3);
    expect(valueOf('divide', -9, 3)).toBe(-3);
  });

  it('atenua artefactos de virgula flutuante', () => {
    expect(valueOf('add', 0.1, 0.2)).toBe(0.3);
    expect(valueOf('multiply', 1.1, 3)).toBe(3.3);
  });

  it('devolve DIVISION_BY_ZERO em vez de Infinity', () => {
    const result = calculate('divide', 8, 0);

    expect(result).toEqual({ ok: false, code: 'DIVISION_BY_ZERO' });
  });

  it('devolve DIVISION_BY_ZERO ao dividir zero por zero', () => {
    expect(calculate('divide', 0, 0)).toEqual({
      ok: false,
      code: 'DIVISION_BY_ZERO',
    });
  });

  it('nao bloqueia divisao por zero negativo-zero', () => {
    expect(calculate('divide', 5, -0)).toEqual({
      ok: false,
      code: 'DIVISION_BY_ZERO',
    });
  });

  it('rejeita operandos nao finitos', () => {
    expect(calculate('add', Number.NaN, 1)).toEqual({
      ok: false,
      code: 'INVALID_OPERAND',
    });
    expect(calculate('multiply', 1, Number.POSITIVE_INFINITY)).toEqual({
      ok: false,
      code: 'INVALID_OPERAND',
    });
  });

  it('rejeita operacoes desconhecidas sem lancar excecoes', () => {
    const unknown = 'power' as Operation;

    expect(calculate(unknown, 2, 3)).toEqual({
      ok: false,
      code: 'UNKNOWN_OPERATION',
    });
  });
});

describe('roundResult', () => {
  it('mantem inteiros intactos', () => {
    expect(roundResult(42)).toBe(42);
    expect(roundResult(-0.5)).toBe(-0.5);
  });

  it('limita a doze digitos significativos', () => {
    expect(roundResult(1 / 3)).toBe(0.333333333333);
  });

  it('preserva valores nao finitos', () => {
    expect(roundResult(Number.NaN)).toBeNaN();
    expect(roundResult(Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY);
  });
});
