import { describe, expect, it } from 'vitest';

import {
  add,
  calculate,
  divide,
  multiply,
  subtract,
} from '../src/domain/arithmetic.js';
import {
  DivisionByZeroError,
  InvalidOperandError,
  isCalculatorError,
  isDivisionByZeroError,
} from '../src/domain/errors.js';

describe('adição', () => {
  it('2 + 3 = 5', () => {
    expect(add(2, 3)).toBe(5);
  });

  it('-5 + 2 = -3 (operandos negativos)', () => {
    expect(add(-5, 2)).toBe(-3);
  });

  it('preserva casas decimais', () => {
    expect(add(1.5, 2.25)).toBe(3.75);
    expect(add(-1.5, 1.5)).toBe(0);
  });

  it('é comutativa', () => {
    expect(add(-7, 2)).toBe(add(2, -7));
  });
});

describe('subtração', () => {
  it('10 - 4 = 6', () => {
    expect(subtract(10, 4)).toBe(6);
  });

  it('resulta negativo quando o segundo operando é maior', () => {
    expect(subtract(4, 10)).toBe(-6);
  });

  it('suporta decimais e negativos', () => {
    expect(subtract(7.5, 2.5)).toBe(5);
    expect(subtract(-5, -2)).toBe(-3);
  });
});

describe('multiplicação', () => {
  it('6 * 7 = 42', () => {
    expect(multiply(6, 7)).toBe(42);
  });

  it('suporta negativos e decimais', () => {
    expect(multiply(-2.5, 4)).toBe(-10);
    expect(multiply(-3, -3)).toBe(9);
  });
});

describe('divisão', () => {
  it('9 / 3 = 3', () => {
    expect(divide(9, 3)).toBe(3);
  });

  it('7.5 / 2 = 3.75 sem arredondamento para inteiro', () => {
    const result = divide(7.5, 2);

    expect(result).toBe(3.75);
    expect(result).not.toBe(3);
    expect(result).not.toBe(4);
  });

  it('suporta divisor decimal', () => {
    expect(divide(1, 0.5)).toBe(2);
    expect(divide(-10, 2)).toBe(-5);
  });

  it('devolve erro de domínio identificável quando o divisor é zero', () => {
    expect(() => divide(5, 0)).toThrow(DivisionByZeroError);
    expect(() => divide(5, 0)).toThrowError(/divis[ãa]o por zero/i);

    let result: number | undefined;
    try {
      result = divide(5, 0);
    } catch (error) {
      expect(isDivisionByZeroError(error)).toBe(true);
      expect(isCalculatorError(error)).toBe(true);
      expect((error as DivisionByZeroError).code).toBe('DIVISION_BY_ZERO');
      expect((error as DivisionByZeroError).divisor).toBe(0);
    }

    // Nunca é devolvido um valor numérico de resultado (Infinity/NaN incluídos).
    expect(result).toBeUndefined();
  });

  it('trata 0 / 0 e o zero negativo como divisão por zero', () => {
    expect(() => divide(0, 0)).toThrow(DivisionByZeroError);
    expect(() => divide(5, -0)).toThrow(DivisionByZeroError);
    expect(() => divide(-5, 0)).toThrow(DivisionByZeroError);
  });
});

describe('calculate', () => {
  it('despacha cada operador suportado', () => {
    expect(calculate(2, '+', 3)).toBe(5);
    expect(calculate(10, '-', 4)).toBe(6);
    expect(calculate(6, '*', 7)).toBe(42);
    expect(calculate(9, '/', 3)).toBe(3);
    expect(calculate(7.5, '/', 2)).toBe(3.75);
    expect(calculate(-5, '+', 2)).toBe(-3);
  });

  it('propaga o erro de divisão por zero', () => {
    expect(() => calculate(5, '/', 0)).toThrow(DivisionByZeroError);
  });

  it('rejeita operador desconhecido com erro de domínio', () => {
    // @ts-expect-error — operador inválido em runtime (ex.: entrada malformada).
    expect(() => calculate(5, '^', 2)).toThrow(InvalidOperandError);
    // @ts-expect-error — operador inválido em runtime.
    expect(() => calculate(5, '^', 2)).toThrowError(/operando "operator"/i);
  });
});

describe('contrato de operandos', () => {
  it.each([
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
  ])('rejeita %s como operando', (_label, value) => {
    expect(() => add(value, 1)).toThrow(InvalidOperandError);
    expect(() => add(1, value)).toThrow(InvalidOperandError);
  });

  it('rejeita valores não numéricos (contrato defensivo)', () => {
    // @ts-expect-error — valor inválido em runtime.
    expect(() => multiply('2', 3)).toThrow(InvalidOperandError);
    // @ts-expect-error — valor inválido em runtime.
    expect(() => subtract(3, null)).toThrow(InvalidOperandError);
  });

  it('identifica o operando inválido na mensagem', () => {
    try {
      // @ts-expect-error — valor inválido em runtime.
      divide('abc', 2);
      expect.unreachable('deveria lançar InvalidOperandError');
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidOperandError);
      expect((error as InvalidOperandError).code).toBe('INVALID_OPERAND');
      expect((error as InvalidOperandError).operand).toBe('left');
      expect((error as InvalidOperandError).value).toBe('abc');
    }
  });
});
