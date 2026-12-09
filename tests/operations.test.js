import assert from "node:assert/strict";
import test from "node:test";

import { formatNumber } from "../src/format.js";
import {
  OPERATORS,
  SUPPORTED_OPERATORS,
  add,
  calculate,
  divide,
  isFiniteNumber,
  multiply,
  subtract,
} from "../src/operations.js";
import { ErrorCode } from "../src/result.js";

/**
 * Asserta um cálculo com sucesso e devolve o valor.
 * @param {{ ok: boolean, value?: number }} result
 * @param {number} expected
 */
function expectValue(result, expected) {
  assert.equal(result.ok, true, "esperava sucesso");
  assert.equal(result.value, expected);
  return result.value;
}

/** Asserta uma falha de domínio com o código esperado. */
function expectError(result, code) {
  assert.equal(result.ok, false, "esperava falha de domínio");
  assert.equal(result.error.code, code);
  assert.equal("value" in result, false, "uma falha não pode transportar valor numérico");
}

test("soma inteiros: 2 + 3 = 5", () => {
  const value = expectValue(add(2, 3), 5);

  assert.equal(formatNumber(value), "5");
});

test("subtração inteiros: 10 - 4 = 6", () => {
  const value = expectValue(subtract(10, 4), 6);

  assert.equal(formatNumber(value), "6");
});

test("multiplicação inteiros: 6 * 7 = 42", () => {
  const value = expectValue(multiply(6, 7), 42);

  assert.equal(formatNumber(value), "42");
});

test("divisão inteira exata: 9 / 3 = 3", () => {
  const value = expectValue(divide(9, 3), 3);

  assert.equal(formatNumber(value), "3");
});

test("divisão decimal: 7.5 / 2 = 3.75 sem arredondar para inteiro", () => {
  const value = expectValue(divide(7.5, 2), 3.75);

  assert.equal(Number.isInteger(value), false);
  assert.equal(formatNumber(value), "3.75");
});

test("decimais em todas as operações", () => {
  expectValue(add(0.5, 0.25), 0.75);
  expectValue(subtract(1.5, 0.5), 1);
  expectValue(multiply(1.5, 2), 3);
  expectValue(divide(1, 4), 0.25);
});

test("operandos negativos: -5 + 2 = -3", () => {
  const value = expectValue(add(-5, 2), -3);

  assert.equal(formatNumber(value), "-3");
});

test("negativos nas restantes operações", () => {
  expectValue(subtract(-5, 2), -7);
  expectValue(multiply(-5, 2), -10);
  expectValue(divide(-9, 3), -3);
  expectValue(divide(9, -3), -3);
});

test("divisão por zero devolve erro de domínio e nunca um valor", () => {
  const result = divide(5, 0);

  expectError(result, ErrorCode.DIVISION_BY_ZERO);
  assert.equal(result.value, undefined);
});

test("divisão por zero negativo (-0) também é rejeitada", () => {
  expectError(divide(5, -0), ErrorCode.DIVISION_BY_ZERO);
});

test("divisão por zero é rejeitada independentemente do dividendo", () => {
  for (const dividend of [0, 1, -1, 7.5, -7.5]) {
    expectError(divide(dividend, 0), ErrorCode.DIVISION_BY_ZERO);
  }
});

test("operandos não numéricos são rejeitados", () => {
  expectError(add("2", 3), ErrorCode.NON_NUMERIC_OPERAND);
  expectError(multiply(2, null), ErrorCode.NON_NUMERIC_OPERAND);
  expectError(subtract(Number.NaN, 1), ErrorCode.NON_NUMERIC_OPERAND);
  expectError(divide(Number.POSITIVE_INFINITY, 2), ErrorCode.NON_NUMERIC_OPERAND);
});

test("resultado não finito devolve INVALID_RESULT", () => {
  expectError(multiply(Number.MAX_VALUE, 2), ErrorCode.INVALID_RESULT);
});

test("calculate despacha pelos quatro operadores", () => {
  expectValue(calculate(2, OPERATORS.ADD, 3), 5);
  expectValue(calculate(10, OPERATORS.SUBTRACT, 4), 6);
  expectValue(calculate(6, OPERATORS.MULTIPLY, 7), 42);
  expectValue(calculate(9, OPERATORS.DIVIDE, 3), 3);
});

test("calculate propaga erro de divisão por zero", () => {
  expectError(calculate(5, OPERATORS.DIVIDE, 0), ErrorCode.DIVISION_BY_ZERO);
});

test("calculate rejeita operador desconhecido", () => {
  expectError(calculate(5, "^", 2), ErrorCode.UNKNOWN_OPERATOR);
  expectError(calculate(5, "", 2), ErrorCode.UNKNOWN_OPERATOR);
  expectError(calculate(5, "plus", 2), ErrorCode.UNKNOWN_OPERATOR);
});

test("lista de operadores suportados é a esperada", () => {
  assert.deepEqual([...SUPPORTED_OPERATORS], ["+", "-", "*", "/"]);
  assert.deepEqual(Object.values(OPERATORS), ["+", "-", "*", "/"]);
});

test("isFiniteNumber distingue números finitos de outros valores", () => {
  assert.equal(isFiniteNumber(0), true);
  assert.equal(isFiniteNumber(-3.75), true);
  assert.equal(isFiniteNumber(Number.NaN), false);
  assert.equal(isFiniteNumber(Number.POSITIVE_INFINITY), false);
  assert.equal(isFiniteNumber("2"), false);
  assert.equal(isFiniteNumber(undefined), false);
});
