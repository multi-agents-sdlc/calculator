import { describe, expect, it } from 'vitest';

import {
  CalculatorError,
  DivisionByZeroError,
  InvalidOperandError,
  add,
  calculate,
  formatDecimal,
  normalizeDecimal,
  parseOperand,
} from '../src/index';

describe('adição de inteiros e decimais', () => {
  it('soma dois inteiros (2 + 3 = 5)', () => {
    expect(add(2, 3)).toBe(5);
  });

  it('soma dois decimais (7.5 + 2.5 = 10)', () => {
    expect(add(7.5, 2.5)).toBe(10);
  });

  it('soma com operando negativo (-3 + 5 = 2)', () => {
    expect(add(-3, 5)).toBe(2);
  });

  it('soma sem artefactos de vírgula flutuante (0.1 + 0.2 = 0.3)', () => {
    const result = add(0.1, 0.2);

    expect(result).toBe(0.3);
    expect(result).not.toBe(0.30000000000000004);
    expect(formatDecimal(result)).toBe('0.3');
  });

  it('soma com zero preserva o outro operando (0 + 4.25 = 4.25)', () => {
    expect(add(0, 4.25)).toBe(4.25);
    expect(add(4.25, 0)).toBe(4.25);
  });

  it('soma decimais negativos (-2.5 + -4 = -6.5)', () => {
    expect(add(-2.5, -4)).toBe(-6.5);
  });

  it('normaliza o resultado de um inteiro negativo sem sinal negativo em -0', () => {
    expect(Object.is(add(-2, 2), -0)).toBe(false);
    expect(formatDecimal(add(-2, 2))).toBe('0');
  });
});

describe('calculate com a operação "+"', () => {
  it('devolve resultado e apresentação a partir de operandos em texto', () => {
    const result = calculate('+', '2', '3');

    expect(result).toMatchObject({ ok: true, operator: '+', value: 5, display: '5', left: 2, right: 3 });
  });

  it('apresenta o resultado inteiro sem casas decimais supérfluas (4.0 -> "4")', () => {
    const result = calculate('+', '1.5', '2.5');

    expect(result.ok).toBe(true);
    expect(result.ok && result.value).toBe(4);
    expect(result.ok && result.display).toBe('4');
  });

  it('mantém as casas decimais significativas (7.5 + 2.5 = 10, 4.25 -> "4.25")', () => {
    expect(calculate('+', '0', '4.25')).toMatchObject({ ok: true, value: 4.25, display: '4.25' });
  });

  it('aceita operandos negativos em texto', () => {
    expect(calculate('+', '-3', '5')).toMatchObject({ ok: true, value: 2, display: '2' });
  });

  it('aceita vírgula como separador decimal', () => {
    expect(calculate('+', '0,1', '0,2')).toMatchObject({ ok: true, value: 0.3, display: '0.3' });
  });

  it('ignora espaços à volta dos operandos', () => {
    expect(calculate('+', ' 2 ', ' 3 ')).toMatchObject({ ok: true, value: 5 });
  });
});

describe('validação de operandos', () => {
  it('rejeita operandos não numéricos identificando o operando inválido', () => {
    const result = calculate('+', '2', 'abc');

    expect(result.ok).toBe(false);

    if (result.ok) {
      throw new Error('esperava um resultado de erro');
    }

    expect(result.error).toBeInstanceOf(InvalidOperandError);
    expect(result.error.code).toBe('INVALID_OPERAND');
    expect(result.error.message).toContain('segundo operando');
    expect(result.error.message).toContain('abc');
    expect(result.invalidOperands).toEqual(['right']);
    // A operação não é executada: não há resultado numérico.
    expect(result).not.toHaveProperty('value');
  });

  it('rejeita operandos vazios sem executar a operação', () => {
    const result = calculate('+', '', '3');

    expect(result.ok).toBe(false);

    if (result.ok) {
      throw new Error('esperava um resultado de erro');
    }

    expect(result.error).toBeInstanceOf(InvalidOperandError);
    expect(result.error.message).toContain('primeiro operando');
    expect(result.invalidOperands).toEqual(['left']);
  });

  it('identifica ambos os operandos inválidos', () => {
    const result = calculate('+', 'abc', '');

    expect(result.ok).toBe(false);

    if (result.ok) {
      throw new Error('esperava um resultado de erro');
    }

    expect(result.invalidOperands).toEqual(['left', 'right']);
  });

  it('propaga erro tipado a partir da validação directa', () => {
    expect(() => parseOperand('abc', 'left')).toThrowError(InvalidOperandError);
    expect(() => parseOperand('', 'right')).toThrowError(InvalidOperandError);
    expect(() => parseOperand('1.2.3', 'right')).toThrowError(InvalidOperandError);
  });

  it('converte operandos válidos em números normalizados', () => {
    expect(parseOperand('2', 'left')).toBe(2);
    expect(parseOperand('-0,5', 'right')).toBe(-0.5);
    expect(parseOperand('4.25', 'left')).toBe(4.25);
    expect(parseOperand(7.5, 'right')).toBe(7.5);
  });

  it('rejeita números não finitos recebidos como number', () => {
    expect(() => parseOperand(Number.NaN, 'left')).toThrowError(InvalidOperandError);
    expect(() => parseOperand(Number.POSITIVE_INFINITY, 'right')).toThrowError(InvalidOperandError);
  });

  it('rejeita operações não suportadas', () => {
    const result = calculate('^', '2', '3');

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.error.code).toBe('UNSUPPORTED_OPERATION');
  });
});

describe('normalização e apresentação decimal', () => {
  it('remove artefactos de vírgula flutuante', () => {
    expect(normalizeDecimal(0.1 + 0.2)).toBe(0.3);
    expect(normalizeDecimal(1.0000000000000002)).toBe(1);
  });

  it('apresenta inteiros sem casas decimais', () => {
    expect(formatDecimal(4)).toBe('4');
    expect(formatDecimal(-10)).toBe('-10');
    expect(formatDecimal(0)).toBe('0');
  });

  it('apresenta decimais sem zeros supérfluos', () => {
    expect(formatDecimal(4.25)).toBe('4.25');
    expect(formatDecimal(0.3)).toBe('0.3');
  });

  it('arredonda dízimas à precisão decimal do produto', () => {
    expect(formatDecimal(1 / 3)).toBe('0.333333333333');
  });

  it('expõe erros tipados com códigos estáveis', () => {
    const divisionByZero = new DivisionByZeroError();

    expect(divisionByZero).toBeInstanceOf(CalculatorError);
    expect(divisionByZero.code).toBe('DIVISION_BY_ZERO');
    expect(divisionByZero.message).toBe('Divisão por zero');
  });
});
