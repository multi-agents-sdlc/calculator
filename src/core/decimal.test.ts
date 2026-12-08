import { describe, expect, it } from 'vitest';

import {
  DECIMAL_PRECISION,
  MAX_MAGNITUDE,
  decimalToNumber,
  decimalToString,
  isDecimalOutOfRange,
  isDecimalZero,
  normalizeDecimal,
  parseDecimal,
  roundDecimal,
  type DecimalValue,
} from './decimal.js';

/** Helper: decimal a partir de unidades + escala. */
function dec(units: bigint, scale: number): DecimalValue {
  return { units, scale };
}

/** Helper: parse garantido (falha o teste se o input for inválido). */
function parse(raw: string): DecimalValue {
  const parsed = parseDecimal(raw);
  if (!parsed.ok) throw new Error(`esperava parse válido de "${raw}", recebi ${parsed.reason}`);
  return parsed.value;
}

describe('parseDecimal', () => {
  it.each([
    { raw: '12', units: 12n, scale: 0 },
    { raw: '-3', units: -3n, scale: 0 },
    { raw: '+4.5', units: 45n, scale: 1 },
    { raw: '4,5', units: 45n, scale: 1 },
    { raw: '.5', units: 5n, scale: 1 },
    { raw: '5.', units: 5n, scale: 0 },
    { raw: '0.10', units: 1n, scale: 1 },
    { raw: '000123', units: 123n, scale: 0 },
    { raw: ' 2.50 ', units: 25n, scale: 1 },
  ])('converte $raw em decimal exacto', ({ raw, units, scale }) => {
    expect(parse(raw)).toEqual({ units, scale });
  });

  it.each(['', '   ', 'abc', '1.2.3', '1e5', '+', '--1', '1 000'])('rejeita %j', (raw) => {
    const parsed = parseDecimal(raw);
    expect(parsed.ok).toBe(false);
  });

  it('distingue input vazio de input não numérico', () => {
    expect(parseDecimal('')).toEqual({ ok: false, reason: 'empty' });
    expect(parseDecimal('abc')).toEqual({ ok: false, reason: 'not-a-number' });
  });

  it('rejeita magnitude acima do limite do produto', () => {
    expect(parseDecimal(String(MAX_MAGNITUDE)).ok).toBe(true);
    expect(parseDecimal('1000000000001')).toEqual({ ok: false, reason: 'out-of-range' });
  });

  it('arredonda entradas com mais casas decimais do que a precisão do contrato', () => {
    const parsed = parse('0.1234567890123');
    expect(decimalToString(parsed)).toBe('0.123456789');
  });
});

describe('roundDecimal', () => {
  it('arredonda meio-para-cima sobre o valor absoluto', () => {
    expect(decimalToString(roundDecimal(dec(25n, 1), 0))).toBe('3');
    expect(decimalToString(roundDecimal(dec(-25n, 1), 0))).toBe('-3');
    expect(decimalToString(roundDecimal(dec(24n, 1), 0))).toBe('2');
    expect(decimalToString(roundDecimal(dec(-24n, 1), 0))).toBe('-2');
  });

  it('mantém valores já dentro da precisão sem alteração', () => {
    expect(roundDecimal(dec(45n, 1))).toEqual({ units: 45n, scale: 1 });
  });

  it('trunca apenas o excedente quando abaixo do meio', () => {
    expect(decimalToString(roundDecimal(dec(12349n, 4), 3))).toBe('1.234');
    expect(decimalToString(roundDecimal(dec(12345n, 4), 3))).toBe('1.235');
  });

  it('respeita a precisão máxima por omissão', () => {
    expect(DECIMAL_PRECISION).toBe(10);
    expect(decimalToString(roundDecimal(dec(1234567890123n, 12)))).toBe('1.2345678901');
  });
});

describe('normalizeDecimal e formatação', () => {
  it('remove zeros à direita mantendo o valor', () => {
    expect(normalizeDecimal(dec(400n, 2))).toEqual({ units: 4n, scale: 0 });
    expect(normalizeDecimal(dec(1500n, 3))).toEqual({ units: 15n, scale: 1 });
  });

  it('colapsa zero numa representação única', () => {
    expect(normalizeDecimal(dec(0n, 5))).toEqual({ units: 0n, scale: 0 });
    expect(decimalToString(dec(0n, 5))).toBe('0');
  });

  it('formata inteiros sem casas decimais supérfluas', () => {
    expect(decimalToString(dec(4n, 0))).toBe('4');
    expect(decimalToString(dec(-4n, 0))).toBe('-4');
    expect(decimalToString(dec(40n, 1))).toBe('4');
  });

  it('formata frações com zero à esquerda e sinal', () => {
    expect(decimalToString(dec(3n, 1))).toBe('0.3');
    expect(decimalToString(dec(-25n, 2))).toBe('-0.25');
    expect(decimalToString(dec(1n, 10))).toBe('0.0000000001');
  });

  it('converte para number apenas como conveniência', () => {
    expect(decimalToNumber(dec(3n, 1))).toBe(0.3);
    expect(decimalToNumber(dec(4n, 0))).toBe(4);
  });
});

describe('predicados decimais', () => {
  it('deteta zero', () => {
    expect(isDecimalZero(dec(0n, 0))).toBe(true);
    expect(isDecimalZero(dec(0n, 4))).toBe(true);
    expect(isDecimalZero(dec(1n, 4))).toBe(false);
  });

  it('deteta magnitude fora do limite', () => {
    expect(isDecimalOutOfRange(dec(1_000_000_000_000n, 0))).toBe(false);
    expect(isDecimalOutOfRange(dec(1_000_000_000_001n, 0))).toBe(true);
    expect(isDecimalOutOfRange(dec(-1_000_000_000_001n, 0))).toBe(true);
  });
});
