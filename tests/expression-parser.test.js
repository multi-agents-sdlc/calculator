import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ErrorCode } from '../src/domain/errors.js';
import { parseExpression, parseOperand } from '../src/parser/expression-parser.js';

describe('parseExpression: formato válido', () => {
  it('analisa "2 + 3"', () => {
    const result = parseExpression('2 + 3');
    assert.equal(result.ok, true);
    assert.deepEqual(result.value, { leftOperand: 2, operator: '+', rightOperand: 3 });
  });

  it('aceita espaços variáveis e ausência de espaços', () => {
    const expected = { leftOperand: 10, operator: '-', rightOperand: 4 };
    for (const input of ['10 - 4', '10-4', '  10   -   4  ', '10\t-\t4']) {
      const result = parseExpression(input);
      assert.equal(result.ok, true, `falhou para "${input}"`);
      assert.deepEqual(result.value, expected);
    }
  });

  it('analisa as quatro operações', () => {
    for (const [input, operator] of [
      ['2 + 3', '+'],
      ['10 - 4', '-'],
      ['6 * 7', '*'],
      ['9 / 3', '/'],
    ]) {
      const result = parseExpression(input);
      assert.equal(result.ok, true, `falhou para "${input}"`);
      assert.equal(result.value.operator, operator);
    }
  });

  it('analisa decimais (AC "7.5 / 2")', () => {
    const result = parseExpression('7.5 / 2');
    assert.equal(result.ok, true);
    assert.deepEqual(result.value, { leftOperand: 7.5, operator: '/', rightOperand: 2 });
  });

  it('analisa operandos negativos (AC "-5 + 2")', () => {
    const result = parseExpression('-5 + 2');
    assert.equal(result.ok, true);
    assert.deepEqual(result.value, { leftOperand: -5, operator: '+', rightOperand: 2 });
  });

  it('analisa negativo à direita do operador', () => {
    const result = parseExpression('6 * -7');
    assert.equal(result.ok, true);
    assert.deepEqual(result.value, { leftOperand: 6, operator: '*', rightOperand: -7 });
  });

  it('normaliza a vírgula decimal para ponto', () => {
    const result = parseExpression('1,5 + 2');
    assert.equal(result.ok, true);
    assert.deepEqual(result.value, { leftOperand: 1.5, operator: '+', rightOperand: 2 });
  });
});

describe('parseExpression: entradas inválidas', () => {
  /** @param {string} input */
  function expectErrorCode(input) {
    const result = parseExpression(input);
    assert.equal(result.ok, false, `esperava erro para "${input}"`);
    assert.equal('value' in result, false, `não pode haver expressão analisada para "${input}"`);
    return result.error.code;
  }

  it('operando não numérico -> NOT_A_NUMBER (AC "abc + 2")', () => {
    assert.equal(expectErrorCode('abc + 2'), ErrorCode.NOT_A_NUMBER);
    assert.equal(expectErrorCode('2 + abc'), ErrorCode.NOT_A_NUMBER);
    assert.equal(expectErrorCode('abc'), ErrorCode.NOT_A_NUMBER);
  });

  it('operador desconhecido -> UNKNOWN_OPERATOR (AC "5 ^ 2")', () => {
    assert.equal(expectErrorCode('5 ^ 2'), ErrorCode.UNKNOWN_OPERATOR);
    assert.equal(expectErrorCode('5 % 2'), ErrorCode.UNKNOWN_OPERATOR);
  });

  it('tokens em falta -> MISSING_OPERANDS (AC "5 +")', () => {
    assert.equal(expectErrorCode('5 +'), ErrorCode.MISSING_OPERANDS);
    assert.equal(expectErrorCode('5'), ErrorCode.MISSING_OPERANDS);
    assert.equal(expectErrorCode(''), ErrorCode.MISSING_OPERANDS);
    assert.equal(expectErrorCode('   '), ErrorCode.MISSING_OPERANDS);
  });

  it('tokens a mais -> INVALID_FORMAT', () => {
    assert.equal(expectErrorCode('2 + 3 + 4'), ErrorCode.INVALID_FORMAT);
  });

  it('entradas não textuais não rebentam o parser', () => {
    for (const input of [undefined, null, 42, {}, []]) {
      const result = parseExpression(/** @type {any} */ (input));
      assert.equal(result.ok, false);
      assert.equal(result.error.code, ErrorCode.MISSING_OPERANDS);
    }
  });
});

describe('parseOperand', () => {
  it('converte literais com ponto e com vírgula', () => {
    assert.equal(parseOperand('7.5'), 7.5);
    assert.equal(parseOperand('7,5'), 7.5);
    assert.equal(parseOperand('-3'), -3);
    assert.equal(parseOperand('0'), 0);
  });
});
