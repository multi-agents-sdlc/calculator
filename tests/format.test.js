import assert from "node:assert/strict";
import test from "node:test";

import { formatNumber } from "../src/format.js";
import { divide } from "../src/operations.js";

test("inteiros são apresentados sem casas decimais", () => {
  assert.equal(formatNumber(5), "5");
  assert.equal(formatNumber(42), "42");
  assert.equal(formatNumber(-3), "-3");
  assert.equal(formatNumber(0), "0");
});

test("decimais usam ponto como separador e não são arredondados para inteiro", () => {
  assert.equal(formatNumber(3.75), "3.75");
  assert.equal(formatNumber(-3.75), "-3.75");
  assert.equal(formatNumber(0.25), "0.25");
});

test("7.5 / 2 é apresentado como 3.75", () => {
  const result = divide(7.5, 2);

  assert.equal(result.ok, true);
  assert.equal(formatNumber(result.value), "3.75");
});

test("ruído de vírgula flutuante é removido sem perder a parte fracionária", () => {
  assert.equal(formatNumber(0.1 + 0.2), "0.3");
  assert.equal(formatNumber(0.3 - 0.1), "0.2");
});

test("dízimas mantêm casas decimais significativas", () => {
  const display = formatNumber(1 / 3);

  assert.match(display, /^0\.3+$/);
  assert.notEqual(display, "0");
});

test("zero negativo é normalizado para 0", () => {
  assert.equal(formatNumber(-0), "0");
});

test("valores não finitos não podem ser formatados", () => {
  assert.throws(() => formatNumber(Number.NaN), TypeError);
  assert.throws(() => formatNumber(Number.POSITIVE_INFINITY), TypeError);
  assert.throws(() => formatNumber("5"), TypeError);
  assert.throws(() => formatNumber(undefined), TypeError);
});
