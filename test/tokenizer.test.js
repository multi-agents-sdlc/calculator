import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DIVISION_BY_ZERO_MESSAGE,
  EMPTY_EXPRESSION_MESSAGE,
  ExpressionError,
  INVALID_TOKEN_MESSAGE,
} from '../src/errors.js';
import { tokenize } from '../src/tokenizer.js';

/**
 * @param {string} expression
 * @returns {ExpressionError}
 */
function captureError(expression) {
  try {
    tokenize(expression);
  } catch (error) {
    assert.ok(error instanceof ExpressionError, 'deve ser um ExpressionError');
    return error;
  }
  assert.fail(`esperava erro para a expressão ${JSON.stringify(expression)}`);
}

describe('tokenizer — operandos numéricos válidos', () => {
  it('aceita inteiros', () => {
    assert.deepEqual(tokenize('42'), [
      { type: 'number', value: 42, raw: '42', position: 0 },
    ]);
  });

  it('aceita decimais com ponto', () => {
    assert.deepEqual(tokenize('12.5'), [
      { type: 'number', value: 12.5, raw: '12.5', position: 0 },
    ]);
  });

  it('aceita decimais com vírgula (convenção pt-PT)', () => {
    assert.deepEqual(tokenize('12,5'), [
      { type: 'number', value: 12.5, raw: '12.5', position: 0 },
    ]);
  });

  it('ignora espaços entre tokens e mantém a posição de cada token', () => {
    assert.deepEqual(tokenize('  7 + 3 '), [
      { type: 'number', value: 7, raw: '7', position: 2 },
      { type: 'operator', value: '+', position: 4 },
      { type: 'number', value: 3, raw: '3', position: 6 },
    ]);
  });

  it('reconhece os operadores suportados', () => {
    const tokens = tokenize('1+2-3*4/5%6');
    assert.deepEqual(
      tokens.filter((token) => token.type === 'operator').map((token) => token.value),
      ['+', '-', '*', '/', '%'],
    );
  });
});

describe('tokenizer — texto não numérico', () => {
  it('rejeita `abc` com INVALID_TOKEN na posição 0', () => {
    const error = captureError('abc');
    assert.equal(error.code, 'INVALID_TOKEN');
    assert.equal(error.message, INVALID_TOKEN_MESSAGE);
    assert.equal(error.message, 'Entrada inválida: introduza apenas números');
    assert.equal(error.position, 0);
  });

  it('rejeita `abc + 2` na posição do primeiro carácter inválido', () => {
    const error = captureError('abc + 2');
    assert.equal(error.code, 'INVALID_TOKEN');
    assert.equal(error.position, 0);
  });

  it('rejeita letras coladas a números na posição correta', () => {
    const error = captureError('12abc');
    assert.equal(error.code, 'INVALID_TOKEN');
    assert.equal(error.position, 2);
  });

  it('rejeita notação científica `1e3` com INVALID_TOKEN', () => {
    const error = captureError('1e3');
    assert.equal(error.code, 'INVALID_TOKEN');
    assert.equal(error.position, 1);
  });

  it('rejeita separadores múltiplos e mal posicionados', () => {
    assert.equal(captureError('1.2.3').position, 3);
    assert.equal(captureError('.5').position, 0);
    assert.equal(captureError('12.').position, 2);
    assert.equal(captureError('1.2,3').position, 3);
  });
});

describe('tokenizer — operador inexistente', () => {
  it('rejeita `5 $ 3` com INVALID_OPERATOR, operador e posição', () => {
    const error = captureError('5 $ 3');
    assert.equal(error.code, 'INVALID_OPERATOR');
    assert.equal(
      error.message,
      "Operador inválido: '$' não é suportado. Operadores válidos: + - * /",
    );
    assert.equal(error.operator, '$');
    assert.equal(error.position, 2);
  });

  it('identifica cada operador não suportado isoladamente', () => {
    assert.equal(captureError('5 ^ 3').operator, '^');
    assert.equal(captureError('5 ^ 3').position, 2);
    assert.equal(captureError('(5 + 3)').operator, '(');
    assert.equal(captureError('(5 + 3)').position, 0);
  });
});

describe('tokenizer — expressões vazias', () => {
  it('rejeita a string vazia', () => {
    const error = captureError('');
    assert.equal(error.code, 'EMPTY_EXPRESSION');
    assert.equal(error.message, EMPTY_EXPRESSION_MESSAGE);
    assert.equal(error.position, null);
  });

  it('rejeita apenas espaços', () => {
    const error = captureError('   \t ');
    assert.equal(error.code, 'EMPTY_EXPRESSION');
  });

  it('rejeita entradas que não são texto', () => {
    // @ts-expect-error entrada propositadamente inválida
    assert.equal(captureError(null).code, 'EMPTY_EXPRESSION');
    // @ts-expect-error entrada propositadamente inválida
    assert.equal(captureError(42).code, 'EMPTY_EXPRESSION');
  });
});
