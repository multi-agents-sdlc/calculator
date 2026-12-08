import { describe, expect, it } from 'vitest';

import {
  DECIMAL_PRECISION,
  addDecimals,
  formatDecimal,
  multiplyDecimals,
  normalize,
  parseDecimal,
  roundToScale,
  subtractDecimals,
} from '../src/domain/decimal.js';

describe('parseDecimal', () => {
  it('interpreta inteiros, decimais e sinais', () => {
    expect(parseDecimal('42')).toEqual({ coefficient: 42n, scale: 0 });
    expect(parseDecimal('-3')).toEqual({ coefficient: -3n, scale: 0 });
    expect(parseDecimal('+3')).toEqual({ coefficient: 3n, scale: 0 });
    expect(parseDecimal('7.5')).toEqual({ coefficient: 75n, scale: 1 });
    expect(parseDecimal('-7,5')).toEqual({ coefficient: -75n, scale: 1 });
    expect(parseDecimal('  2.500  ')).toEqual({ coefficient: 25n, scale: 1 });
    expect(parseDecimal('.5')).toEqual({ coefficient: 5n, scale: 1 });
    expect(parseDecimal('0.0')).toEqual({ coefficient: 0n, scale: 0 });
    expect(parseDecimal('-0.0')).toEqual({ coefficient: 0n, scale: 0 });
  });

  it('devolve null para entradas inválidas', () => {
    for (const invalid of ['', '   ', 'abc', '1.2.3', '1e5', '.', '-', '1 2', '0x10']) {
      expect(parseDecimal(invalid)).toBeNull();
    }
  });

  it('rejeita operandos absurdamente longos', () => {
    expect(parseDecimal('1'.repeat(65))).toBeNull();
  });
});

describe('formatDecimal', () => {
  it('omite casas decimais supérfluas', () => {
    expect(formatDecimal({ coefficient: 40n, scale: 1 })).toBe('4');
    expect(formatDecimal({ coefficient: 450n, scale: 2 })).toBe('4.5');
    expect(formatDecimal({ coefficient: 0n, scale: 5 })).toBe('0');
    expect(formatDecimal({ coefficient: -3000n, scale: 3 })).toBe('-3');
  });

  it('preserva zeros internos e valores menores que 1', () => {
    expect(formatDecimal({ coefficient: 5n, scale: 1 })).toBe('0.5');
    expect(formatDecimal({ coefficient: -5n, scale: 3 })).toBe('-0.005');
    expect(formatDecimal({ coefficient: 1005n, scale: 3 })).toBe('1.005');
  });
});

describe('normalize / roundToScale', () => {
  it('remove zeros à direita sem alterar o valor', () => {
    expect(normalize({ coefficient: 1200n, scale: 3 })).toEqual({ coefficient: 12n, scale: 1 });
    expect(normalize({ coefficient: 0n, scale: 4 })).toEqual({ coefficient: 0n, scale: 0 });
  });

  it('arredonda metade para longe do zero', () => {
    expect(formatDecimal(roundToScale({ coefficient: 125n, scale: 3 }, 2))).toBe('0.13');
    expect(formatDecimal(roundToScale({ coefficient: -125n, scale: 3 }, 2))).toBe('-0.13');
    expect(formatDecimal(roundToScale({ coefficient: 124n, scale: 3 }, 2))).toBe('0.12');
  });
});

describe('aritmética exata', () => {
  it('evita artefactos de vírgula flutuante', () => {
    const sum = addDecimals({ coefficient: 1n, scale: 1 }, { coefficient: 2n, scale: 1 });
    expect(formatDecimal(sum)).toBe('0.3');
    expect(0.1 + 0.2).not.toBe(0.3); // confirma que o problema existe em IEEE-754
  });

  it('subtrai e multiplica com sinais mistos', () => {
    const difference = subtractDecimals(
      { coefficient: 75n, scale: 1 },
      { coefficient: 25n, scale: 1 },
    );
    expect(formatDecimal(difference)).toBe('5');

    const product = multiplyDecimals(
      { coefficient: -25n, scale: 1 },
      { coefficient: -4n, scale: 0 },
    );
    expect(formatDecimal(product)).toBe('10');
  });

  it('define a precisão decimal do produto', () => {
    expect(DECIMAL_PRECISION).toBe(10);
  });
});
