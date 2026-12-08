import { describe, expect, it } from 'vitest';

import { add, type CalculationResult } from '../src/index.js';

function expectResult(result: CalculationResult, formatted: string, isInteger: boolean): void {
  expect(result.formatted).toBe(formatted);
  expect(result.isInteger).toBe(isInteger);
}

describe('adição', () => {
  it('soma inteiros e apresenta o resultado como inteiro (2 + 3 = 5)', () => {
    const result = add('2', '3');

    expectResult(result, '5', true);
    expect(result.value.coefficient).toBe(5n);
    expect(result.value.scale).toBe(0);
  });

  it('soma decimais sem erro de representação (1,5 + 2,25 = 3,75)', () => {
    expectResult(add('1,5', '2,25'), '3.75', false);
  });

  it('aceita o ponto como separador decimal, com o mesmo resultado', () => {
    expectResult(add('1.5', '2.25'), '3.75', false);
  });

  it('soma inteiros com precisão além do limite seguro de Number', () => {
    expectResult(add('999999999999999999', '1'), '1000000000000000000', true);
  });

  it('preserva o sinal em operandos negativos (-2 + 3 = 1; -2 + -3 = -5)', () => {
    expectResult(add('-2', '3'), '1', true);
    expectResult(add('-2', '-3'), '-5', true);
    expectResult(add('-1,25', '-0,75'), '-2', true);
  });

  it('respeita a identidade do zero (0 + 7 = 7; 7 + 0 = 7; 0 + 0 = 0)', () => {
    expectResult(add('0', '7'), '7', true);
    expectResult(add('7', '0'), '7', true);
    expectResult(add('0', '0'), '0', true);
    expectResult(add('-0', '7'), '7', true);
  });

  it('normaliza resultados decimais com zeros à direita (0,5 + 0,5 = 1)', () => {
    expectResult(add('0,5', '0,5'), '1', true);
    expectResult(add('1,10', '2,20'), '3.3', false);
  });

  it('é comutativa nos casos testados', () => {
    expect(add('1,5', '2,25').formatted).toBe(add('2,25', '1,5').formatted);
    expect(add('-2', '3').formatted).toBe(add('3', '-2').formatted);
  });

  it('não partilha estado entre invocações', () => {
    expect(add('2', '3').formatted).toBe('5');
    expect(add('2', '3').formatted).toBe('5');
    expect(add('4', '6').formatted).toBe('10');
  });
});
