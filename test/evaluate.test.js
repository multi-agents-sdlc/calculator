import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CalculationError, SUPPORTED_OPERATIONS, evaluate } from '../src/application/evaluate.js';

describe('evaluate', () => {
  it('calcula as operações suportadas', () => {
    assert.equal(evaluate({ name: 'soma', args: ['2', '3'] }), 5);
    assert.equal(evaluate({ name: 'subtracao', args: ['5', '3'] }), 2);
    assert.equal(evaluate({ name: 'multiplicacao', args: ['2', '4'] }), 8);
    assert.equal(evaluate({ name: 'divisao', args: ['9', '2'] }), 4.5);
  });

  it('expõe a lista de operações para o menu de ajuda', () => {
    assert.deepEqual([...SUPPORTED_OPERATIONS], ['soma', 'subtracao', 'multiplicacao', 'divisao']);
  });

  it('rejeita operação desconhecida com mensagem clara', () => {
    assert.throws(() => evaluate({ name: 'raiz', args: ['4'] }), (error) => {
      assert.ok(error instanceof CalculationError);
      assert.match(error.message, /Operação desconhecida: "raiz"/);
      return true;
    });
  });

  it('rejeita número de operandos incorrecto', () => {
    assert.throws(() => evaluate({ name: 'soma', args: ['2'] }), /espera 2 operandos/);
  });

  it('rejeita operandos não numéricos', () => {
    assert.throws(() => evaluate({ name: 'soma', args: ['2', 'abc'] }), /Operando inválido: "abc"/);
  });

  it('rejeita divisão por zero', () => {
    assert.throws(() => evaluate({ name: 'divisao', args: ['1', '0'] }), /dividir por zero/);
  });
});
