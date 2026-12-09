import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { ERROR_CODES } from '../src/domain/errors.js';
import { parseExpression } from '../src/domain/parser.js';

describe('parser: formato valido', () => {
  test('interpreta "2 + 3"', () => {
    assert.deepEqual(parseExpression('2 + 3'), {
      ok: true,
      value: { left: 2, operator: '+', right: 3 },
    });
  });

  test('aceita espacos variaveis, tabs e espaco inicial/final', () => {
    const expected = { ok: true, value: { left: 10, operator: '-', right: 4 } };

    assert.deepEqual(parseExpression('10 - 4'), expected);
    assert.deepEqual(parseExpression('  10   -    4  '), expected);
    assert.deepEqual(parseExpression('\t10\t-\t4\t'), expected);
  });

  test('interpreta decimais', () => {
    assert.deepEqual(parseExpression('7.5 / 2'), {
      ok: true,
      value: { left: 7.5, operator: '/', right: 2 },
    });
    assert.deepEqual(parseExpression('0.5 + 0.25'), {
      ok: true,
      value: { left: 0.5, operator: '+', right: 0.25 },
    });
  });

  test('interpreta operandos negativos', () => {
    assert.deepEqual(parseExpression('-5 + 2'), {
      ok: true,
      value: { left: -5, operator: '+', right: 2 },
    });
    assert.deepEqual(parseExpression('-5 * -2'), {
      ok: true,
      value: { left: -5, operator: '*', right: -2 },
    });
  });

  test('cobre os quatro operadores suportados', () => {
    for (const operator of ['+', '-', '*', '/']) {
      const result = parseExpression(`8 ${operator} 2`);

      assert.equal(result.ok, true);
      assert.equal(result.value.operator, operator);
    }
  });
});

describe('parser: operador desconhecido', () => {
  test('rejeita "5 ^ 2"', () => {
    const result = parseExpression('5 ^ 2');

    assert.equal(result.ok, false);
    assert.equal(result.error.code, ERROR_CODES.UNKNOWN_OPERATOR);
  });

  test('rejeita "5 // 2" e "5 % 2"', () => {
    for (const input of ['5 // 2', '5 % 2', '5 x 2']) {
      const result = parseExpression(input);

      assert.equal(result.ok, false, `esperava erro para "${input}"`);
      assert.equal(result.error.code, ERROR_CODES.UNKNOWN_OPERATOR);
    }
  });
});

describe('parser: operando nao numerico', () => {
  test('rejeita "abc + 2"', () => {
    const result = parseExpression('abc + 2');

    assert.equal(result.ok, false);
    assert.equal(result.error.code, ERROR_CODES.INVALID_NUMBER);
  });

  test('rejeita "2 / abc" e "1,5 + 2"', () => {
    for (const input of ['2 / abc', '1,5 + 2', '2 + 3abc']) {
      const result = parseExpression(input);

      assert.equal(result.ok, false, `esperava erro para "${input}"`);
      assert.equal(result.error.code, ERROR_CODES.INVALID_NUMBER);
    }
  });
});

describe('parser: tokens em falta ou em excesso', () => {
  test('rejeita "5 +" e "+ 5"', () => {
    for (const input of ['5 +', '+ 5', '5', '']) {
      const result = parseExpression(input);

      assert.equal(result.ok, false, `esperava erro para "${input}"`);
      assert.equal(result.error.code, ERROR_CODES.INVALID_FORMAT);
    }
  });

  test('rejeita "2 + 3 4" e "2+3"', () => {
    for (const input of ['2 + 3 4', '2+3']) {
      const result = parseExpression(input);

      assert.equal(result.ok, false, `esperava erro para "${input}"`);
      assert.equal(result.error.code, ERROR_CODES.INVALID_FORMAT);
    }
  });

  test('rejeita entradas que nao sejam string', () => {
    for (const input of [undefined, null, 42]) {
      const result = parseExpression(input);

      assert.equal(result.ok, false, `esperava erro para ${String(input)}`);
      assert.equal(result.error.code, ERROR_CODES.INVALID_FORMAT);
    }
  });
});
