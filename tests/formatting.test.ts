import { describe, expect, it } from 'vitest';

import {
  add,
  divide,
  formatDecimal,
  isIntegerDecimal,
  multiply,
  normalize,
  parseDecimal,
  subtract,
} from '../src/index.js';

describe('normalização e apresentação de resultados', () => {
  it('remove zeros à direita supérfluos (2,50 é apresentado como 2,5)', () => {
    expect(formatDecimal(parseDecimal('2,50'))).toBe('2.5');
    expect(add('2,50', '0').formatted).toBe('2.5');
    expect(multiply('1,25', '2,00').formatted).toBe('2.5');
  });

  it('apresenta inteiros sem parte decimal (10,00 → 10)', () => {
    expect(formatDecimal(parseDecimal('10,00'))).toBe('10');
    expect(subtract('10,5', '0,5').formatted).toBe('10');
    expect(divide('10', '2').formatted).toBe('5');
    expect(divide('10', '4').formatted).not.toMatch(/0$/);
  });

  it('apresenta o zero de forma canónica, sem sinal nem decimais', () => {
    expect(formatDecimal(parseDecimal('0,00'))).toBe('0');
    expect(formatDecimal(parseDecimal('-0'))).toBe('0');
    expect(subtract('2,5', '2,5').formatted).toBe('0');
  });

  it('preserva o sinal negativo em resultados decimais (-0,50 → -0,5)', () => {
    expect(formatDecimal(parseDecimal('-0,50'))).toBe('-0.5');
    expect(subtract('-1,25', '1,25').formatted).toBe('-2.5');
  });

  it('não usa notação exponencial em resultados pequenos (0,1 × 0,2 → 0,02)', () => {
    const formatted = multiply('0,1', '0,2').formatted;

    expect(formatted).toBe('0.02');
    expect(formatted).not.toMatch(/[eE]/);
  });

  it('preserva zeros significativos no interior do número (1,005 → 1,005)', () => {
    expect(formatDecimal(parseDecimal('1,005'))).toBe('1.005');
    expect(formatDecimal(parseDecimal('0,0001'))).toBe('0.0001');
  });

  it('normaliza a representação interna (coeficiente e escala)', () => {
    expect(normalize({ coefficient: 2500n, scale: 3 })).toEqual({ coefficient: 25n, scale: 1 });
    expect(normalize({ coefficient: 0n, scale: 4 })).toEqual({ coefficient: 0n, scale: 0 });
    expect(normalize({ coefficient: -1200n, scale: 2 })).toEqual({ coefficient: -12n, scale: 0 });
  });

  it('distingue inteiros de decimais exatos', () => {
    expect(isIntegerDecimal(parseDecimal('5'))).toBe(true);
    expect(isIntegerDecimal(parseDecimal('5,00'))).toBe(true);
    expect(isIntegerDecimal(parseDecimal('5,01'))).toBe(false);
    expect(add('2', '3').isInteger).toBe(true);
    expect(divide('10', '4').isInteger).toBe(false);
  });
});
