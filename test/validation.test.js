import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ERROR_CODES,
  InputError,
  OPERAND_FIELDS,
  SUPPORTED_OPERATORS,
  isEmptyInput,
  parseNumericValue,
  parseOperand,
  parseOperator,
  validateCalculationInput,
} from "../src/index.js";

/**
 * Executa `fn` e devolve o InputError lançado (falha se nada for lançado).
 * @param {() => unknown} fn
 * @returns {InputError}
 */
function expectInputError(fn) {
  try {
    fn();
  } catch (error) {
    assert.ok(error instanceof InputError, `esperado InputError, obtido ${String(error)}`);
    return error;
  }

  throw new assert.AssertionError({ message: "esperado um erro de validação" });
}

describe("validação de operandos", () => {
  it("converte valores numéricos válidos", () => {
    assert.equal(parseOperand("12"), 12);
    assert.equal(parseOperand("  -2.5 "), -2.5);
    assert.equal(parseOperand("3,5"), 3.5);
    assert.equal(parseOperand("+0.25"), 0.25);
    assert.equal(parseOperand(42), 42);
    assert.equal(parseOperand(".5"), 0.5);
  });

  it("deteta operando vazio", () => {
    for (const raw of ["", "   ", "\t\n", null, undefined]) {
      const error = expectInputError(() => parseOperand(raw));

      assert.equal(error.code, ERROR_CODES.OPERAND_EMPTY);
      assert.match(error.message, /está vazio/);
      assert.match(error.message, /Introduza um número/);
    }
  });

  it("identifica o campo na mensagem de operando vazio", () => {
    const first = expectInputError(() => parseOperand("", { field: "left" }));
    const second = expectInputError(() => parseOperand("", { field: "right" }));

    assert.ok(first.message.includes(OPERAND_FIELDS.left));
    assert.ok(second.message.includes(OPERAND_FIELDS.right));
  });

  it("deteta texto não numérico", () => {
    for (const raw of ["abc", "12abc", "1,2,3", "1.2.3", "--3", "1e5", "0x10", "٣", true, {}, []]) {
      const error = expectInputError(() => parseOperand(raw, { field: "right" }));

      assert.equal(error.code, ERROR_CODES.OPERAND_NOT_NUMERIC, `valor ${JSON.stringify(raw)}`);
      assert.match(error.message, /não é um número válido/);
      assert.match(error.message, /Introduza apenas números/);
      assert.ok(error.message.includes(OPERAND_FIELDS.right));
    }
  });

  it("rejeita números não finitos", () => {
    for (const raw of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const error = expectInputError(() => parseOperand(raw));

      assert.equal(error.code, ERROR_CODES.OPERAND_NOT_NUMERIC);
    }
  });

  it("nunca expõe detalhes internos na mensagem", () => {
    const error = expectInputError(() => parseOperand("abc"));

    assert.doesNotMatch(error.message, /stack|trace|exception/i);
    assert.doesNotMatch(error.message, /\b(NaN|undefined|null)\b/);
    assert.doesNotMatch(error.message, /E_[A-Z_]+/);
  });

  it("classifica vazio antes de não numérico", () => {
    assert.equal(isEmptyInput(" "), true);
    assert.equal(isEmptyInput(0), false);
    assert.equal(parseNumericValue(" "), null);
  });
});

describe("validação de operador", () => {
  it("aceita os operadores suportados, com espaços à volta", () => {
    for (const operator of SUPPORTED_OPERATORS) {
      assert.equal(parseOperator(operator), operator);
      assert.equal(parseOperator(` ${operator} `), operator);
    }
  });

  it("deteta operador vazio", () => {
    for (const raw of ["", "  ", null, undefined]) {
      const error = expectInputError(() => parseOperator(raw));

      assert.equal(error.code, ERROR_CODES.OPERATOR_EMPTY);
      assert.match(error.message, /Não indicou qual a operação/);
      for (const operator of SUPPORTED_OPERATORS) {
        assert.ok(error.message.includes(operator));
      }
    }
  });

  it("deteta operador inexistente e lista os suportados", () => {
    for (const raw of ["%", "abc", "x", "÷", "**", 7]) {
      const error = expectInputError(() => parseOperator(raw));

      assert.equal(error.code, ERROR_CODES.OPERATOR_UNSUPPORTED, `operador ${JSON.stringify(raw)}`);
      assert.match(error.message, /não é válido/);
      assert.ok(
        error.message.includes(String(raw).trim()),
        "mensagem deve identificar o operador introduzido",
      );
      for (const operator of SUPPORTED_OPERATORS) {
        assert.ok(error.message.includes(operator), `mensagem deve listar "${operator}"`);
      }
    }
  });
});

describe("validateCalculationInput", () => {
  it("devolve os valores normalizados para entradas válidas", () => {
    assert.deepEqual(validateCalculationInput({ left: "7", operator: " / ", right: "2" }), {
      left: 7,
      operator: "/",
      right: 2,
    });
  });

  it("reporta apenas o primeiro campo inválido", () => {
    const error = expectInputError(() =>
      validateCalculationInput({ left: "abc", operator: "%", right: "" }),
    );

    assert.equal(error.code, ERROR_CODES.OPERAND_NOT_NUMERIC);

    const operatorError = expectInputError(() =>
      validateCalculationInput({ left: "1", operator: "%", right: "" }),
    );

    assert.equal(operatorError.code, ERROR_CODES.OPERATOR_UNSUPPORTED);
  });

  it("trata entrada ausente como operando vazio", () => {
    const error = expectInputError(() => validateCalculationInput({}));

    assert.equal(error.code, ERROR_CODES.OPERAND_EMPTY);
  });
});
