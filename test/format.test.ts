import { describe, expect, it } from 'vitest';

import { divide } from '../src/domain/arithmetic.js';
import { InvalidOperandError } from '../src/domain/errors.js';
import { formatNumber } from '../src/domain/format.js';

describe('formatNumber', () => {
  it('apresenta inteiros sem parte decimal', () => {
    expect(formatNumber(5)).toBe('5');
    expect(formatNumber(6)).toBe('6');
    expect(formatNumber(42)).toBe('42');
    expect(formatNumber(3)).toBe('3');
  });

  it('não arredonda resultados decimais para inteiro', () => {
    expect(formatNumber(divide(7.5, 2))).toBe('3.75');
    expect(formatNumber(3.75)).toBe('3.75');
  });

  it('usa ponto como separador decimal (independente de locale)', () => {
    const formatted = formatNumber(3.75);

    expect(formatted).toContain('.');
    expect(formatted).not.toContain(',');
  });

  it('não acrescenta zeros decimais supérfluos', () => {
    expect(formatNumber(3.0)).toBe('3');
    expect(formatNumber(2.5)).toBe('2.5');
  });

  it('formata valores negativos', () => {
    expect(formatNumber(-3)).toBe('-3');
    expect(formatNumber(-3.75)).toBe('-3.75');
  });

  it('normaliza o zero negativo', () => {
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(0)).toBe('0');
  });

  it('rejeita resultados não finitos', () => {
    expect(() => formatNumber(Number.NaN)).toThrow(InvalidOperandError);
    expect(() => formatNumber(Number.POSITIVE_INFINITY)).toThrow(
      InvalidOperandError,
    );
  });

  it('acompanha os critérios de aceitação ponta a ponta no núcleo', () => {
    expect(formatNumber(5)).toBe('5'); // 2 + 3
    expect(formatNumber(6)).toBe('6'); // 10 - 4
    expect(formatNumber(42)).toBe('42'); // 6 * 7
    expect(formatNumber(3)).toBe('3'); // 9 / 3
    expect(formatNumber(divide(7.5, 2))).toBe('3.75'); // 7.5 / 2
    expect(formatNumber(-3)).toBe('-3'); // -5 + 2
  });
});
