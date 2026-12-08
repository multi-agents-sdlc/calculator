import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ERROR_CODES, InputError, calculate, evaluate, messageFor } from "../src/index.js";

describe("cálculo com entradas válidas (sem regressões)", () => {
  const cases = [
    { left: "7", operator: "+", right: "5", expected: 12 },
    { left: "7", operator: "-", right: "5", expected: 2 },
    { left: "7", operator: "*", right: "5", expected: 35 },
    { left: "7", operator: "/", right: "5", expected: 1.4 },
    { left: 0, operator: "+", right: 0, expected: 0 },
    { left: "-3,5", operator: "*", right: "2", expected: -7 },
    { left: "10", operator: "/", right: "4", expected: 2.5 },
  ];

  for (const { left, operator, right, expected } of cases) {
    it(`${String(left)} ${operator} ${String(right)} = ${expected}`, () => {
      assert.equal(calculate({ left, operator, right }), expected);
      assert.deepEqual(evaluate({ left, operator, right }), { ok: true, result: expected });
    });
  }
});

describe("evaluate() — contrato seguro", () => {
  it("devolve sucesso discriminado para entradas válidas", () => {
    const outcome = evaluate({ left: "1", operator: "+", right: "2" });

    assert.equal(outcome.ok, true);
    assert.deepEqual(Object.keys(outcome).sort(), ["ok", "result"]);
  });

  it("devolve erro discriminado para operando não numérico, sem lançar", () => {
    const outcome = evaluate({ left: "abc", operator: "+", right: "2" });

    assert.equal(outcome.ok, false);
    assert.deepEqual(outcome.error, {
      code: ERROR_CODES.OPERAND_NOT_NUMERIC,
      message: messageFor(ERROR_CODES.OPERAND_NOT_NUMERIC, { field: "primeiro operando" }),
    });
    assert.deepEqual(Object.keys(outcome.error).sort(), ["code", "message"]);
  });

  it("devolve erro discriminado para operando vazio", () => {
    const outcome = evaluate({ left: "1", operator: "+", right: "" });

    assert.equal(outcome.ok, false);
    assert.equal(outcome.error.code, ERROR_CODES.OPERAND_EMPTY);
    assert.match(outcome.error.message, /segundo operando/);
  });

  it("devolve erro discriminado para operador inexistente", () => {
    const outcome = evaluate({ left: "1", operator: "%", right: "2" });

    assert.equal(outcome.ok, false);
    assert.equal(outcome.error.code, ERROR_CODES.OPERATOR_UNSUPPORTED);
    assert.ok(outcome.error.message.includes("%"));
  });

  it("devolve erro discriminado para operador vazio", () => {
    const outcome = evaluate({ left: "1", operator: "   ", right: "2" });

    assert.equal(outcome.ok, false);
    assert.equal(outcome.error.code, ERROR_CODES.OPERATOR_EMPTY);
  });

  it("trata divisão por zero como erro de negócio, não como exceção matemática", () => {
    // calculate() lança InputError controlado (não Infinity nem exceção nativa).
    assert.throws(() => calculate({ left: "1", operator: "/", right: "0" }), InputError);

    const outcome = evaluate({ left: "1", operator: "/", right: "0" });

    assert.equal(outcome.ok, false);
    assert.deepEqual(outcome.error, {
      code: ERROR_CODES.DIVISION_BY_ZERO,
      message: messageFor(ERROR_CODES.DIVISION_BY_ZERO),
    });
    assert.match(outcome.error.message, /Não é possível dividir por zero/);
    assert.match(outcome.error.message, /divisor diferente de zero/);
  });

  it("não expõe stack trace nem detalhes internos em nenhuma falha", () => {
    const invalidInputs = [
      { left: "", operator: "", right: "" },
      { left: "abc", operator: "+", right: "1" },
      { left: "1", operator: "abc", right: "1" },
      { left: "1", operator: "/", right: "0" },
      { left: 0, operator: "/", right: 0 },
      { left: null, operator: null, right: null },
      { left: {}, operator: [], right: () => 1 },
      { left: Number.NaN, operator: "+", right: 1 },
      { left: "1", operator: "+", right: Number.POSITIVE_INFINITY },
    ];

    for (const input of invalidInputs) {
      const outcome = evaluate(input);

      assert.equal(outcome.ok, false, `esperado erro para ${JSON.stringify(input)}`);
      const serialized = JSON.stringify(outcome.error);

      assert.ok(!serialized.includes("stack"));
      assert.ok(!serialized.includes("Error"));
      assert.deepEqual(Object.keys(outcome.error).sort(), ["code", "message"]);
      assert.ok(outcome.error.message.length > 0);
    }
  });

  it("permanece estável para entradas arbitrárias (nunca lança)", () => {
    const weirdInputs = [
      undefined,
      null,
      {},
      { left: "1" },
      { operator: "+" },
      { left: "1", operator: "+" },
      { left: "1,000", operator: "*", right: "2" },
      { left: "  ", operator: " ", right: "  " },
      { left: "1e309", operator: "+", right: "0" },
      { left: "0", operator: "/", right: "-0" },
      { left: "-0", operator: "/", right: "0.0" },
    ];

    for (const input of weirdInputs) {
      assert.doesNotThrow(() => evaluate(/** @type {never} */ (input)));
      assert.equal(typeof evaluate(/** @type {never} */ (input)).ok, "boolean");
    }
  });
});
