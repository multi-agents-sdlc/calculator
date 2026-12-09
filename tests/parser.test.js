import assert from "node:assert/strict";
import test from "node:test";

import { isNumberToken, parseExpression } from "../src/parser.js";
import { ErrorCode } from "../src/result.js";

/** Asserta parse com sucesso e devolve a expressão. */
function expectParsed(input, left, operator, right) {
  const result = parseExpression(input);

  assert.equal(result.ok, true, `esperava sucesso para "${input}"`);
  assert.deepEqual(result.value, { left, operator, right });
  return result.value;
}

/** Asserta parse com falha do código esperado. */
function expectParseError(input, code) {
  const result = parseExpression(input);

  assert.equal(result.ok, false, `esperava falha para "${input}"`);
  assert.equal(result.error.code, code, `código inesperado para "${input}"`);
  assert.equal("value" in result, false);
  return result.error;
}

test("formato canónico é aceite", () => {
  expectParsed("2 + 3", 2, "+", 3);
  expectParsed("10 - 4", 10, "-", 4);
  expectParsed("6 * 7", 6, "*", 7);
  expectParsed("9 / 3", 9, "/", 3);
});

test("espaçamento variável é tolerado", () => {
  expectParsed("2+3", 2, "+", 3);
  expectParsed("2  +   3", 2, "+", 3);
  expectParsed("\t2\t+\t3\t", 2, "+", 3);
  expectParsed("   6   *   7   ", 6, "*", 7);
  expectParsed("9/3", 9, "/", 3);
});

test("decimais são convertidos para número", () => {
  expectParsed("7.5 / 2", 7.5, "/", 2);
  expectParsed("0.5+0.25", 0.5, "+", 0.25);
  expectParsed(".5 + 1", 0.5, "+", 1);
});

test("operandos negativos são aceites", () => {
  expectParsed("-5 + 2", -5, "+", 2);
  expectParsed("-5+2", -5, "+", 2);
  expectParsed("5 - -2", 5, "-", -2);
  expectParsed("-5 * -2", -5, "*", -2);
});

test("operador desconhecido devolve UNKNOWN_OPERATOR", () => {
  expectParseError("5 ^ 2", ErrorCode.UNKNOWN_OPERATOR);
  expectParseError("5 % 2", ErrorCode.UNKNOWN_OPERATOR);
  expectParseError("5 mod 2", ErrorCode.UNKNOWN_OPERATOR);
});

test("operando não numérico devolve NON_NUMERIC_OPERAND", () => {
  expectParseError("abc + 2", ErrorCode.NON_NUMERIC_OPERAND);
  expectParseError("5 + abc", ErrorCode.NON_NUMERIC_OPERAND);
  expectParseError("2.3.4 + 1", ErrorCode.NON_NUMERIC_OPERAND);
  expectParseError("1e3 + 2", ErrorCode.NON_NUMERIC_OPERAND);
});

test("tokens em falta devolvem MISSING_OPERAND", () => {
  expectParseError("5 +", ErrorCode.MISSING_OPERAND);
  expectParseError("+ 5", ErrorCode.MISSING_OPERAND);
  expectParseError("5 + ", ErrorCode.MISSING_OPERAND);
  expectParseError("5", ErrorCode.MISSING_OPERAND);
});

test("entrada vazia devolve EMPTY_INPUT", () => {
  expectParseError("", ErrorCode.EMPTY_INPUT);
  expectParseError("    ", ErrorCode.EMPTY_INPUT);
  expectParseError(null, ErrorCode.EMPTY_INPUT);
  expectParseError(undefined, ErrorCode.EMPTY_INPUT);
});

test("tokens a mais devolvem INVALID_INPUT", () => {
  expectParseError("2 + 3 + 4", ErrorCode.INVALID_INPUT);
});

test("isNumberToken valida tokens numéricos", () => {
  assert.equal(isNumberToken("2"), true);
  assert.equal(isNumberToken("-2"), true);
  assert.equal(isNumberToken("+2"), true);
  assert.equal(isNumberToken("7.5"), true);
  assert.equal(isNumberToken(".5"), true);
  assert.equal(isNumberToken("abc"), false);
  assert.equal(isNumberToken("2a"), false);
  assert.equal(isNumberToken(""), false);
  assert.equal(isNumberToken(2), false);
});
