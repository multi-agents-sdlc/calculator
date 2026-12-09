import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DIVISION_BY_ZERO_MESSAGE,
  INVALID_INPUT_MESSAGE,
  INPUT_FORMAT,
  RESULT_NOT_FINITE_MESSAGE,
  toUserMessage,
} from '../src/domain/error-messages.js';
import { CalculatorError, ErrorCode } from '../src/domain/errors.js';
import { divide } from '../src/domain/operations.js';
import { parseExpression } from '../src/parser/expression-parser.js';

describe('mapeamento erro -> mensagem de utilizador', () => {
  it('divisão por zero tem mensagem explícita e distinta', () => {
    const message = toUserMessage({ code: ErrorCode.DIVISION_BY_ZERO });
    assert.equal(message, DIVISION_BY_ZERO_MESSAGE);
    assert.match(message, /divisão por zero/i);
    assert.match(message, /não é permitida/i);
    assert.notEqual(message, INVALID_INPUT_MESSAGE);
  });

  it('erros de entrada apontam o formato esperado', () => {
    for (const code of [
      ErrorCode.MISSING_OPERANDS,
      ErrorCode.UNKNOWN_OPERATOR,
      ErrorCode.NOT_A_NUMBER,
      ErrorCode.INVALID_FORMAT,
    ]) {
      const message = toUserMessage({ code });
      assert.equal(message, INVALID_INPUT_MESSAGE);
      assert.ok(message.includes(INPUT_FORMAT), `mensagem sem formato esperado: ${message}`);
    }
  });

  it('erro de overflow tem mensagem própria, sem detalhes internos', () => {
    const message = toUserMessage({ code: ErrorCode.RESULT_NOT_FINITE });
    assert.equal(message, RESULT_NOT_FINITE_MESSAGE);
    assert.notEqual(message, INVALID_INPUT_MESSAGE);
  });

  it('código desconhecido ou ausente cai num fallback seguro', () => {
    assert.equal(toUserMessage({ code: 'QUALQUER_COISA' }), INVALID_INPUT_MESSAGE);
    assert.equal(toUserMessage(undefined), INVALID_INPUT_MESSAGE);
    assert.equal(toUserMessage(null), INVALID_INPUT_MESSAGE);
  });

  it('não expõe stack traces nem nomes de classes na mensagem', () => {
    const error = new CalculatorError(ErrorCode.DIVISION_BY_ZERO);
    const message = toUserMessage(error);
    assert.ok(!message.includes('CalculatorError'));
    assert.ok(!message.includes('at '));
  });

  it('mapeia o erro real devolvido pelas operações', () => {
    const result = divide(5, 0);
    assert.equal(result.ok, false);
    assert.equal(toUserMessage(result.error), DIVISION_BY_ZERO_MESSAGE);
  });

  it('mapeia o erro real devolvido pelo parser', () => {
    const result = parseExpression('abc + 2');
    assert.equal(result.ok, false);
    assert.equal(toUserMessage(result.error), INVALID_INPUT_MESSAGE);
  });
});
