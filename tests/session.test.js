import test from 'node:test';
import assert from 'node:assert/strict';

import { ERROR_CATALOG, ERROR_CODES } from '../src/errorCatalog.js';
import { CalculatorSession } from '../src/session.js';
import { assertFriendlyMessage, withoutThrowing } from './support/friendlyMessage.js';

test('integração: após erro de validação a sessão continua e calcula corretamente', () => {
  const session = new CalculatorSession();

  const failed = withoutThrowing(() => session.calculate('abc', '+', '3'), 'erro de texto');
  assert.equal(failed.ok, false);
  assert.equal(failed.error.code, ERROR_CODES.VALOR_NAO_NUMERICO);
  assert.equal(session.lastError, failed.error);
  assert.equal(session.lastResult, null, 'um erro não deve produzir resultado');

  const succeeded = withoutThrowing(() => session.calculate('2', '+', '3'), 'operação válida após erro');
  assert.deepEqual(succeeded, { ok: true, value: 5 });
  assert.equal(session.lastError, null, 'o erro anterior deve ser limpo após sucesso');
  assert.equal(session.lastResult, 5);
  assert.equal(session.history.length, 1);
});

test('integração: sequência de erros distintos não interrompe a sessão', () => {
  const session = new CalculatorSession();

  const scenarios = [
    { args: ['abc', '+', '1'], code: ERROR_CODES.VALOR_NAO_NUMERICO },
    { args: ['1', '+', ''], code: ERROR_CODES.OPERANDO_VAZIO },
    { args: ['1', '%', '1'], code: ERROR_CODES.OPERADOR_INVALIDO },
    { args: ['1', '  ', '1'], code: ERROR_CODES.OPERADOR_VAZIO },
    { args: ['1', '/', '0'], code: ERROR_CODES.DIVISAO_POR_ZERO },
  ];

  for (const { args, code } of scenarios) {
    const outcome = withoutThrowing(() => session.calculate(...args), `erro ${code}`);
    assert.equal(outcome.ok, false);
    assert.equal(outcome.error.code, code);
    assert.equal(outcome.error.message, ERROR_CATALOG[code]);
    assertFriendlyMessage(outcome.error.message, { label: `mensagem de ${code}` });
    assert.equal(session.lastError.code, code);
  }

  assert.equal(session.history.length, 0, 'erros não entram no histórico de cálculos');

  const recovered = withoutThrowing(() => session.calculate('9', '/', '3'), 'recuperação');
  assert.deepEqual(recovered, { ok: true, value: 3 });
  assert.equal(session.lastError, null);
  assert.equal(session.lastResult, 3);
});

test('integração: erro de divisão por zero não propaga exceção e permite nova tentativa', () => {
  const session = new CalculatorSession();

  const division = withoutThrowing(() => session.calculate('10', '/', '0'), 'divisão por zero');
  assert.equal(division.ok, false);
  assert.equal(division.error.code, ERROR_CODES.DIVISAO_POR_ZERO);
  assert.match(division.error.message, /não é possível dividir por zero/i);
  assertFriendlyMessage(division.error.message);

  const retry = withoutThrowing(() => session.calculate('10', '/', '2'), 'nova tentativa');
  assert.deepEqual(retry, { ok: true, value: 5 });
});

test('integração: histórico preserva os cálculos válidos na ordem de execução', () => {
  const session = new CalculatorSession();

  session.calculate('1', '+', '1');
  session.calculate('x', '+', '1');
  session.calculate('2', '*', '3');
  session.calculate('5', '/', '0');
  session.calculate('10', '-', '4');

  assert.deepEqual(
    session.history.map((entry) => entry.value),
    [2, 6, 6],
  );
  assert.equal(session.lastResult, 6);
});

test('sessões são independentes (a suíte não depende de estado partilhado)', () => {
  const first = new CalculatorSession();
  const second = new CalculatorSession();

  first.calculate('abc', '+', '1');
  assert.equal(first.lastError.code, ERROR_CODES.VALOR_NAO_NUMERICO);
  assert.equal(second.lastError, null, 'a segunda sessão não deve herdar o erro da primeira');
  assert.equal(second.history.length, 0);

  assert.deepEqual(second.calculate('4', '+', '4'), { ok: true, value: 8 });
  assert.equal(first.lastError.code, ERROR_CODES.VALOR_NAO_NUMERICO, 'o erro da primeira sessão mantém-se');
});
