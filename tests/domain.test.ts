import { describe, expect, it } from 'vitest';
import { calculate } from '../src/domain/calculator.js';
import { CalculatorError, DivisionByZeroError } from '../src/domain/errors.js';

describe('calculate', () => {
  it('executa as operações binárias disponíveis', () => {
    expect(calculate('soma', [2, 3]).value).toBe(5);
    expect(calculate('subtracao', [7, 4]).value).toBe(3);
    expect(calculate('multiplicacao', [6, 7]).value).toBe(42);
    expect(calculate('divisao', [8, 2]).value).toBe(4);
    expect(calculate('potencia', [2, 10]).value).toBe(1024);
  });

  it('executa a operação unária', () => {
    expect(calculate('raiz-quadrada', [9]).value).toBe(3);
  });

  it('devolve a operação e os operandos usados', () => {
    const result = calculate('soma', [2, 3]);

    expect(result.operation.id).toBe('soma');
    expect(result.operands).toEqual([2, 3]);
  });

  it('não guarda estado entre cálculos', () => {
    expect(calculate('soma', [2, 3]).value).toBe(5);
    expect(calculate('soma', [2, 3]).value).toBe(5);
  });

  it('rejeita divisão por zero com erro de domínio', () => {
    expect(() => calculate('divisao', [1, 0])).toThrow(DivisionByZeroError);
  });

  it('rejeita operações inexistentes', () => {
    expect(() => calculate('logaritmo', [1, 2])).toThrowError(CalculatorError);
    expect(() => calculate('logaritmo', [1, 2])).toThrowError(/não existe/);
  });

  it('rejeita número de operandos errado', () => {
    expect(() => calculate('soma', [2])).toThrowError(/requer 2 operando/);
    expect(() => calculate('raiz-quadrada', [9, 4])).toThrowError(/requer 1 operando/);
  });

  it('rejeita operandos não finitos', () => {
    expect(() => calculate('soma', [Number.NaN, 1])).toThrowError(/não é um número válido/);
    expect(() => calculate('soma', [Number.POSITIVE_INFINITY, 1])).toThrowError(
      /não é um número válido/,
    );
  });

  it('rejeita raiz quadrada de número negativo', () => {
    expect(() => calculate('raiz-quadrada', [-4])).toThrowError(/número negativo/);
  });

  it('rejeita resultados não representáveis', () => {
    expect(() => calculate('potencia', [10, 400])).toThrowError(/não é representável/);
  });
});
