import assert from "node:assert/strict";
import test from "node:test";

import { EXPECTED_FORMAT, FALLBACK_MESSAGE, messageFor } from "../src/messages.js";
import { ErrorCode, failure } from "../src/result.js";

/**
 * Constrói o erro de domínio a partir de uma falha, tal como o chamador faz.
 * @param {string} code
 */
function errorFor(code) {
  const result = failure(code);

  assert.equal(result.ok, false);
  return result.error;
}

test("o formato esperado documentado é <número> <operador> <número>", () => {
  assert.equal(EXPECTED_FORMAT, "<número> <operador> <número>");
});

test("divisão por zero tem mensagem explícita e sem resultado", () => {
  const message = messageFor(errorFor(ErrorCode.DIVISION_BY_ZERO));

  assert.match(message, /divisão por zero/i);
  assert.match(message, /não é permitida/i);
  assert.doesNotMatch(message, /\d/, "a mensagem de erro não pode expor um resultado numérico");
});

test("erros de entrada indicam o formato esperado", () => {
  const inputErrorCodes = [
    ErrorCode.EMPTY_INPUT,
    ErrorCode.INVALID_INPUT,
    ErrorCode.MISSING_OPERAND,
    ErrorCode.NON_NUMERIC_OPERAND,
    ErrorCode.UNKNOWN_OPERATOR,
    ErrorCode.INVALID_RESULT,
  ];

  for (const code of inputErrorCodes) {
    const message = messageFor(errorFor(code));

    assert.ok(message.length > 0, `mensagem vazia para ${code}`);
    assert.match(message, /^Erro:/, `mensagem de ${code} deve ser identificada como erro`);
    assert.ok(
      message.includes(EXPECTED_FORMAT),
      `mensagem de ${code} deve indicar o formato esperado`,
    );
    assert.notEqual(message, FALLBACK_MESSAGE, `código ${code} caiu no fallback`);
  }
});

test("operador desconhecido lista os operadores aceites", () => {
  const message = messageFor(errorFor(ErrorCode.UNKNOWN_OPERATOR));

  for (const operator of ["+", "-", "*", "/"]) {
    assert.ok(message.includes(operator), `mensagem deve mencionar o operador ${operator}`);
  }
});

test("todos os códigos de domínio têm mensagem dedicada", () => {
  for (const code of Object.values(ErrorCode)) {
    const message = messageFor(errorFor(code));

    assert.notEqual(message, FALLBACK_MESSAGE, `código ${code} caiu no fallback`);
  }
});

test("erro desconhecido cai na mensagem genérica", () => {
  assert.equal(messageFor({ code: "QUALQUER_COISA" }), FALLBACK_MESSAGE);
  assert.equal(messageFor(null), FALLBACK_MESSAGE);
  assert.equal(messageFor(undefined), FALLBACK_MESSAGE);
  assert.match(FALLBACK_MESSAGE, /Erro:/);
});
