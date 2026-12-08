import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { evaluateExpression } from '../src/calculator.js';
import { formatResult } from '../src/format.js';

/**
 * @param {unknown} expression
 * @returns {{ code: string, message: string, position: number | null, operator: string | null }}
 */
function expectError(expression) {
  const result = evaluateExpression(expression);
  assert.equal(result.ok, false, `esperava erro para ${JSON.stringify(expression)}`);
  assert.ok(result.ok === false);
  return result.error;
}

/**
 * @param {unknown} expression
 * @returns {CalcValue}
 */
function expectValue(expression) {
  const result = evaluateExpression(expression);
  assert.ok(result.ok, `esperava sucesso para ${JSON.stringify(expression)}`);
  assert.equal(result.ok, true);
  return /** @type {{ ok: true, value: number }} */ (result).value;
}

/** @typedef {number} CalcValue */

describe('evaluateExpression — comportamento funcional mantido', () => {
  it('devolve o resultado de uma expressão válida', () => {
    assert.equal(expectValue('7 + 3'), 10);
  });

  it('respeita a precedência dos operadores', () => {
    assert.equal(expectValue('2 + 3 * 4'), 14);
    assert.equal(expectValue('10 - 4 / 2'), 8);
    assert.equal(expectValue('5 % 2'), 1);
  });

  it('aceita decimais com ponto e com vírgula', () => {
    assert.equal(expectValue('12.5 + 0.5'), 13);
    assert.equal(expectValue('12,5 + 0,5'), 13);
    assert.equal(expectValue('10 / 4'), 2.5);
  });

  it('aceita sinais unários', () => {
    assert.equal(expectValue('-5 + 3'), -2);
    assert.equal(expectValue('5 - -3'), 8);
  });

  it('devolve um resultado imutável', () => {
    const result = evaluateExpression('7 + 3');
    assert.ok(Object.isFrozen(result));
  });
});

describe('evaluateExpression — texto não numérico', () => {
  it('rejeita `abc + 2` com INVALID_TOKEN e posição', () => {
    const error = expectError('abc + 2');
    assert.equal(error.code, 'INVALID_TOKEN');
    assert.equal(error.message, 'Entrada inválida: introduza apenas números');
    assert.equal(error.position, 0);
  });

  it('rejeita `1e3` explicitamente (formato não suportado)', () => {
    const error = expectError('1e3');
    assert.equal(error.code, 'INVALID_TOKEN');
    assert.equal(error.position, 1);
  });

  it('nunca converte texto inválido em 0 nem em NaN propagado', () => {
    for (const expression of ['abc', 'abc + 2', '2 + abc', 'nan + 1', 'undefined', '1e3']) {
      const result = evaluateExpression(expression);
      assert.equal(result.ok, false);
      assert.ok(result.ok === false);
      assert.equal(typeof result.error.message, 'string');
      assert.notEqual(result.error.message, '');
    }
  });
});

describe('evaluateExpression — operador inexistente', () => {
  it('rejeita `5 $ 3` com mensagem e posição', () => {
    const error = expectError('5 $ 3');
    assert.equal(error.code, 'INVALID_OPERATOR');
    assert.equal(
      error.message,
      "Operador inválido: '$' não é suportado. Operadores válidos: + - * /",
    );
    assert.equal(error.operator, '$');
    assert.equal(error.position, 2);
  });
});

describe('evaluateExpression — divisão/resto por zero', () => {
  it('rejeita `5 / 0` sem devolver Infinity', () => {
    const error = expectError('5 / 0');
    assert.equal(error.code, 'DIVISION_BY_ZERO');
    assert.equal(error.message, 'Erro: divisão por zero não é permitida');
    assert.equal(error.position, 2);
  });

  it('rejeita `5 % 0` com o mesmo erro', () => {
    const error = expectError('5 % 0');
    assert.equal(error.code, 'DIVISION_BY_ZERO');
    assert.equal(error.message, 'Erro: divisão por zero não é permitida');
  });

  it('rejeita `0 / 0` e divisões encadeadas por zero', () => {
    assert.equal(expectError('0 / 0').code, 'DIVISION_BY_ZERO');
    assert.equal(expectError('10 / 2 / 0').code, 'DIVISION_BY_ZERO');
    assert.equal(expectError('7 + 10 / (2 - 2)'.replace('(2 - 2)', '0')).code, 'DIVISION_BY_ZERO');
  });

  it('nunca devolve Infinity ou NaN como resultado', () => {
    for (const expression of ['5 / 0', '5 % 0', '0 / 0']) {
      const result = evaluateExpression(expression);
      assert.equal(result.ok, false);
    }
    const overflow = evaluateExpression(`${'9'.repeat(200)} * ${'9'.repeat(200)}`);
    assert.equal(overflow.ok, false);
    assert.ok(overflow.ok === false);
    assert.equal(overflow.error.code, 'RESULT_OVERFLOW');
  });
});

describe('evaluateExpression — expressões vazias ou mal formadas', () => {
  it('rejeita expressão vazia com mensagem clara', () => {
    const error = expectError('');
    assert.equal(error.code, 'EMPTY_EXPRESSION');
    assert.equal(error.message, 'Entrada inválida: introduza uma expressão');
  });

  it('rejeita expressão só com espaços', () => {
    assert.equal(expectError('    ').code, 'EMPTY_EXPRESSION');
  });

  it('rejeita operando em falta e operandos colados', () => {
    assert.equal(expectError('5 +').code, 'MALFORMED_EXPRESSION');
    assert.equal(expectError('* 5').code, 'MALFORMED_EXPRESSION');
    assert.equal(expectError('5 3').code, 'MALFORMED_EXPRESSION');
  });
});

describe('evaluateExpression — erros controlados', () => {
  it('nunca lança exceções para entradas arbitrárias', () => {
    const inputs = [
      'abc + 2',
      '5 $ 3',
      '5 / 0',
      '',
      '   ',
      '1e3',
      '()',
      '+++',
      '...',
      '\u0000',
      '🙂 + 1',
      // @ts-expect-error entradas que não são texto
      null,
      // @ts-expect-error entradas que não são texto
      undefined,
      // @ts-expect-error entradas que não são texto
      { toString: () => '7 + 3' },
      // @ts-expect-error entradas que não são texto
      42,
    ];

    for (const input of inputs) {
      assert.doesNotThrow(() => evaluateExpression(input));
      const result = evaluateExpression(input);
      assert.equal(result.ok, false);
      assert.ok(result.ok === false);
      assert.equal(typeof result.error.code, 'string');
      assert.equal(typeof result.error.message, 'string');
    }
  });

  it('é determinístico: a mesma entrada inválida produz sempre o mesmo erro', () => {
    for (const input of ['abc + 2', '5 $ 3', '5 / 0', '', '1e3']) {
      assert.deepEqual(evaluateExpression(input), evaluateExpression(input));
    }
  });

  it('formata o erro com a posição, sem stack trace', () => {
    const message = formatResult(evaluateExpression('5 $ 3'));
    assert.equal(
      message,
      "Operador inválido: '$' não é suportado. Operadores válidos: + - * / (posição 2)",
    );
    assert.equal(formatResult(evaluateExpression('7 + 3')), 'Resultado: 10');
  });
});
