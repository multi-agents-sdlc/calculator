import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { calculate, isSupportedOperator } from "../src/domain/calculator.js";
import { CalculationError, isCalculationError } from "../src/domain/errors.js";
import {
  GENERIC_ERROR_MESSAGE,
  SUPPORTED_OPERATORS,
  messageFor,
  messageForCode,
} from "../src/domain/messages.js";

describe("calculate", () => {
  it("mantém os resultados das operações suportadas (sem regressões)", () => {
    assert.equal(calculate(2, "+", 3), 5);
    assert.equal(calculate(7, "-", 10), -3);
    assert.equal(calculate(2.5, "*", 4), 10);
    assert.equal(calculate(10, "/", 4), 2.5);
    assert.equal(calculate(-6, "+", 6), 0);
  });

  it("sinaliza divisão por zero como erro de domínio", () => {
    assert.throws(
      () => calculate(5, "/", 0),
      (error: unknown) => isCalculationError(error) && error.code === "DIVISION_BY_ZERO",
    );
  });

  it("sinaliza operador não suportado como erro de domínio", () => {
    for (const operator of ["%", "abc", ""]) {
      assert.throws(
        () => calculate(5, operator, 3),
        (error: unknown) => isCalculationError(error) && error.code === "INVALID_OPERATOR",
      );
    }
  });

  it("sinaliza operandos não finitos como erro de domínio", () => {
    assert.throws(
      () => calculate(Number.NaN, "+", 1),
      (error: unknown) => isCalculationError(error) && error.code === "INVALID_OPERAND",
    );
    assert.throws(
      () => calculate(1, "+", Number.POSITIVE_INFINITY),
      (error: unknown) => isCalculationError(error) && error.code === "INVALID_OPERAND",
    );
  });

  it("expõe a lista de operadores suportados de forma consistente", () => {
    assert.deepEqual([...SUPPORTED_OPERATORS], ["+", "-", "*", "/"]);
    for (const operator of SUPPORTED_OPERATORS) {
      assert.equal(isSupportedOperator(operator), true);
    }
    assert.equal(isSupportedOperator("%"), false);
  });
});

describe("catálogo de mensagens", () => {
  it("devolve mensagem amigável para cada código conhecido", () => {
    const codes = [
      "MISSING_INPUT",
      "INVALID_INPUT_FORMAT",
      "INVALID_OPERAND",
      "INVALID_OPERATOR",
      "DIVISION_BY_ZERO",
    ] as const;

    for (const code of codes) {
      const message = messageForCode(code);
      assert.equal(typeof message, "string");
      assert.ok(message.length > 10, `mensagem demasiado curta para ${code}`);
    }
  });

  it("lista os operadores suportados na mensagem de operador inválido", () => {
    const message = messageForCode("INVALID_OPERATOR");
    for (const operator of SUPPORTED_OPERATORS) {
      assert.ok(message.includes(operator), `mensagem não menciona "${operator}"`);
    }
  });

  it("indica que o valor deve ser numérico", () => {
    assert.match(messageForCode("INVALID_OPERAND"), /num[eé]rico/i);
  });

  it("indica que não é possível dividir por zero", () => {
    assert.match(messageForCode("DIVISION_BY_ZERO"), /zero/i);
  });

  it("usa a mensagem genérica para erros não mapeados", () => {
    assert.equal(messageFor(new TypeError("boom")), GENERIC_ERROR_MESSAGE);
    assert.equal(messageFor("string qualquer"), GENERIC_ERROR_MESSAGE);
    assert.equal(messageFor(undefined), GENERIC_ERROR_MESSAGE);
  });

  it("não expõe detalhes internos nas mensagens do catálogo", () => {
    const messages = [
      messageForCode("MISSING_INPUT"),
      messageForCode("INVALID_INPUT_FORMAT"),
      messageForCode("INVALID_OPERAND"),
      messageForCode("INVALID_OPERATOR"),
      messageForCode("DIVISION_BY_ZERO"),
      GENERIC_ERROR_MESSAGE,
    ];

    for (const message of messages) {
      assert.doesNotMatch(message, /\bError\b/);
      assert.doesNotMatch(message, /stack/i);
      assert.doesNotMatch(message, /\sat\s/);
      assert.doesNotMatch(message, /\bundefined\b|\bnull\b|\bNaN\b/);
      assert.doesNotMatch(message, /TypeError|RangeError|SyntaxError/);
    }
  });

  it("a mensagem de um erro de domínio é a do seu código", () => {
    const error = new CalculationError("DIVISION_BY_ZERO", "detalhe interno");
    assert.equal(messageFor(error), messageForCode("DIVISION_BY_ZERO"));
    assert.doesNotMatch(messageFor(error), /detalhe interno/);
  });
});
