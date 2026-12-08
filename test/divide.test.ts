import { describe, expect, it } from 'vitest';

import {
  DECIMAL_PRECISION,
  formatDecimal,
  parseDecimal,
} from '../src/domain/decimal.js';
import { DIVISION_BY_ZERO_CODE, DIVISION_BY_ZERO_MESSAGE } from '../src/domain/errors.js';
import { divide } from '../src/domain/operations.js';

function operand(raw: string) {
  const value = parseDecimal(raw);
  if (value === null) throw new Error(`operando inválido no teste: "${raw}"`);
  return value;
}

function divideAndFormat(dividend: string, divisor: string, precision?: number): string {
  const outcome =
    precision === undefined
      ? divide(operand(dividend), operand(divisor))
      : divide(operand(dividend), operand(divisor), precision);

  if (!outcome.ok) throw new Error(`esperava sucesso, obtive: ${outcome.error.code}`);
  return formatDecimal(outcome.value);
}

describe('divisão — casos de sucesso', () => {
  it('divide inteiros com resultado decimal (9 ÷ 2 = 4.5)', () => {
    expect(divideAndFormat('9', '2')).toBe('4.5');
  });

  it('divide decimais exatos sem artefactos de vírgula flutuante', () => {
    expect(divideAndFormat('7.5', '2.5')).toBe('3');
    expect(divideAndFormat('0.3', '0.1')).toBe('3');
    expect(divideAndFormat('1', '8')).toBe('0.125');
  });

  it('zero como dividendo devolve 0 (0 ÷ 5 = 0)', () => {
    expect(divideAndFormat('0', '5')).toBe('0');
    expect(divideAndFormat('0.0', '5')).toBe('0');
  });

  it('não mostra casas decimais supérfluas quando o resultado é inteiro', () => {
    expect(divideAndFormat('8', '2')).toBe('4');
    expect(divideAndFormat('4.0', '1')).toBe('4');
  });

  it('aplica a regra de sinal (-7.5 ÷ 2.5 = -3)', () => {
    expect(divideAndFormat('-7.5', '2.5')).toBe('-3');
    expect(divideAndFormat('-6', '2')).toBe('-3');
    expect(divideAndFormat('6', '-2')).toBe('-3');
    expect(divideAndFormat('-6', '-2')).toBe('3');
  });

  it('preserva a precisão máxima em cadeia (10 casas decimais)', () => {
    expect(DECIMAL_PRECISION).toBe(10);
    expect(divideAndFormat('123', '1000')).toBe('0.123');
  });
});

describe('divisão — dízimas e arredondamento', () => {
  it('arredonda 1 ÷ 3 à precisão decimal do contrato', () => {
    expect(divideAndFormat('1', '3')).toBe('0.3333333333');
  });

  it('arredonda para cima quando o dígito seguinte é >= 5 (2 ÷ 3)', () => {
    expect(divideAndFormat('2', '3')).toBe('0.6666666667');
    expect(divideAndFormat('20', '3')).toBe('6.6666666667');
    expect(divideAndFormat('1', '6')).toBe('0.1666666667');
  });

  it('é consistente entre chamadas e entre frações equivalentes', () => {
    const first = divideAndFormat('1', '3');
    const second = divideAndFormat('1', '3');
    expect(first).toBe(second);
    expect(divideAndFormat('2', '6')).toBe(first);
  });

  it('arredonda metade para longe do zero, de forma simétrica', () => {
    expect(divideAndFormat('1', '8', 2)).toBe('0.13');
    expect(divideAndFormat('-1', '8', 2)).toBe('-0.13');
    expect(divideAndFormat('1', '4', 1)).toBe('0.3');
    expect(divideAndFormat('-1', '4', 1)).toBe('-0.3');
    expect(divideAndFormat('2', '3', 4)).toBe('0.6667');
  });

  it('permite precisão explícita sem alterar o valor exato', () => {
    expect(divideAndFormat('9', '2', 4)).toBe('4.5');
    expect(divideAndFormat('0', '7', 6)).toBe('0');
  });
});

describe('divisão — erro de domínio "Divisão por zero"', () => {
  it('devolve erro tipado para divisor inteiro zero (10 ÷ 0)', () => {
    const outcome = divide(operand('10'), operand('0'));

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;

    expect(outcome.error.code).toBe(DIVISION_BY_ZERO_CODE);
    expect(outcome.error.message).toBe('Divisão por zero');
    expect(outcome.error.message).toBe(DIVISION_BY_ZERO_MESSAGE);
    expect('value' in outcome).toBe(false);
  });

  it('deteta divisor zero independentemente da representação ("0.000", "-0", "0,0")', () => {
    for (const divisor of ['0.000', '-0', '0,0', '+0.0']) {
      const outcome = divide(operand('3'), operand(divisor));
      expect(outcome.ok).toBe(false);
      if (!outcome.ok) expect(outcome.error.code).toBe(DIVISION_BY_ZERO_CODE);
    }
  });

  it('não lança exceção não controlada', () => {
    expect(() => divide(operand('-2.5'), operand('0'))).not.toThrow();
  });
});
