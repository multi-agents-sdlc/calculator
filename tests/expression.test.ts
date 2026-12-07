import { describe, expect, it } from 'vitest';
import { ExpressionError, evaluateExpression, formatNumber } from '../src/domain/expression.ts';

describe('evaluateExpression', () => {
  it('respeita a precedência de operadores', () => {
    expect(evaluateExpression('2 + 3 * 4')).toBe(14);
    expect(evaluateExpression('(2 + 3) * 4')).toBe(20);
    expect(evaluateExpression('10 - 4 - 3')).toBe(3);
    expect(evaluateExpression('2 ^ 3 ^ 2')).toBe(512);
  });

  it('suporta sinais unários e decimais', () => {
    expect(evaluateExpression('-3 + 1')).toBe(-2);
    expect(evaluateExpression('1.5 * 2')).toBe(3);
    expect(evaluateExpression('2 * -4')).toBe(-8);
  });

  it('rejeita expressões inválidas com mensagem clara', () => {
    expect(() => evaluateExpression('')).toThrow(ExpressionError);
    expect(() => evaluateExpression('2 +')).toThrow(/caractere inesperado|incompleta/);
    expect(() => evaluateExpression('abc')).toThrow(/caractere inesperado/);
    expect(() => evaluateExpression('(1 + 2')).toThrow(/parêntese não fechado/);
    expect(() => evaluateExpression('1 / 0')).toThrow(/divisão por zero/);
  });
});

describe('formatNumber', () => {
  it('evita ruído de vírgula flutuante', () => {
    expect(formatNumber(0.1 + 0.2)).toBe('0.3');
    expect(formatNumber(4)).toBe('4');
    expect(formatNumber(-0)).toBe('0');
  });
});
