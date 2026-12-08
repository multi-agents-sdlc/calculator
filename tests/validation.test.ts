import { describe, expect, it } from 'vitest';

import {
  CalculationError,
  DivisionByZeroError,
  InvalidOperandError,
  UnsupportedOperatorError,
  calculate,
  type Operator,
} from '../src/index.js';
import { captureError } from './helpers/capture-error.js';

const OPERATORS: readonly Operator[] = ['add', 'subtract', 'multiply', 'divide'];

const INVALID_OPERANDS: readonly string[] = [
  '',
  '   ',
  'abc',
  '10a',
  '1,2,3',
  '1.2.3',
  '--2',
  '+-1',
  '1e5',
  'R$ 10',
  '1 000',
  'null',
  'undefined',
  'NaN',
];

describe('validação de operandos', () => {
  it('rejeita um operando vazio com erro de validação identificável', () => {
    const error = captureError(() => calculate('add', '', '3'));

    expect(error).toBeInstanceOf(InvalidOperandError);
    expect(error).toBeInstanceOf(CalculationError);
    expect(error).toBeInstanceOf(Error);
    expect((error as InvalidOperandError).code).toBe('INVALID_OPERAND');
    expect((error as Error).message).toMatch(/vazio/i);
  });

  it('rejeita um operando não numérico sem calcular resultado', () => {
    const error = captureError(() => calculate('add', '2', 'abc'));

    expect(error).toBeInstanceOf(InvalidOperandError);
    expect((error as InvalidOperandError).code).toBe('INVALID_OPERAND');
    expect((error as InvalidOperandError).operand).toBe('abc');
    // Nenhum cálculo é efetuado: o erro não transporta resultado.
    expect(error).not.toHaveProperty('value');
    expect(error).not.toHaveProperty('formatted');
  });

  it.each(INVALID_OPERANDS)('rejeita o operando inválido "%s" em todas as operações', (operand) => {
    for (const operator of OPERATORS) {
      const error = captureError(() => calculate(operator, operand, '2'));

      expect(error, `${operator} com operando esquerdo "${operand}"`).toBeInstanceOf(
        InvalidOperandError,
      );
      expect((error as InvalidOperandError).code).toBe('INVALID_OPERAND');

      const rightError = captureError(() => calculate(operator, '2', operand));

      expect(rightError, `${operator} com operando direito "${operand}"`).toBeInstanceOf(
        InvalidOperandError,
      );
    }
  });

  it('rejeita operandos numéricos não finitos (NaN e Infinity)', () => {
    expect(() => calculate('add', Number.NaN, '2')).toThrow(InvalidOperandError);
    expect(() => calculate('add', '2', Number.POSITIVE_INFINITY)).toThrow(InvalidOperandError);
    expect(() => calculate('multiply', Number.NEGATIVE_INFINITY, '2')).toThrow(InvalidOperandError);
  });

  it('a validação ocorre antes da operação: operando inválido prevalece sobre divisor zero', () => {
    const error = captureError(() => calculate('divide', 'abc', '0'));

    expect(error).toBeInstanceOf(InvalidOperandError);
    expect(error).not.toBeInstanceOf(DivisionByZeroError);
    expect((error as InvalidOperandError).code).toBe('INVALID_OPERAND');
  });

  it('rejeita um operador não suportado', () => {
    const error = captureError(() => calculate('modulo' as Operator, '10', '3'));

    expect(error).toBeInstanceOf(UnsupportedOperatorError);
    expect((error as UnsupportedOperatorError).code).toBe('UNSUPPORTED_OPERATOR');
  });

  it('aceita os formatos válidos com e sem sinal e com ambos os separadores', () => {
    expect(calculate('add', '07', '1').formatted).toBe('8');
    expect(calculate('add', '+1,5', ',5').formatted).toBe('2');
    expect(calculate('add', '-0.25', '0.25').formatted).toBe('0');
    expect(calculate('divide', '10', '4').formatted).toBe('2.5');
  });

  it('as mensagens de erro não expõem detalhes internos nem stack traces', () => {
    const error = captureError(() => calculate('add', 'abc', '1')) as Error;

    expect(error.message).not.toMatch(/\bat\s+\w+\s+\(/);
    expect(error.message.length).toBeLessThan(200);
  });
});
