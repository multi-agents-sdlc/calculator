import assert from "node:assert/strict";
import test from "node:test";

import { CalculationError, ErrorCode, failure, isFailure, isSuccess, success } from "../src/result.js";

test("success devolve valor e marca ok", () => {
  const result = success(5);

  assert.equal(result.ok, true);
  assert.equal(result.value, 5);
  assert.equal(isSuccess(result), true);
  assert.equal(isFailure(result), false);
});

test("failure devolve erro de domínio com código estável e sem valor", () => {
  const result = failure(ErrorCode.DIVISION_BY_ZERO, "divisor zero");

  assert.equal(result.ok, false);
  assert.equal(result.error instanceof CalculationError, true);
  assert.equal(result.error.code, ErrorCode.DIVISION_BY_ZERO);
  assert.equal(result.error.detail, "divisor zero");
  assert.equal("value" in result, false);
  assert.equal(isSuccess(result), false);
  assert.equal(isFailure(result), true);
});

test("CalculationError expõe nome, código e mensagem", () => {
  const error = new CalculationError(ErrorCode.INVALID_INPUT);

  assert.equal(error.name, "CalculationError");
  assert.equal(error.code, ErrorCode.INVALID_INPUT);
  assert.equal(error.message, ErrorCode.INVALID_INPUT);
  assert.equal(error instanceof Error, true);
});

test("todos os códigos de erro são únicos e em maiúsculas", () => {
  const codes = Object.values(ErrorCode);

  assert.equal(new Set(codes).size, codes.length);
  for (const code of codes) {
    assert.match(code, /^[A-Z][A-Z_]*$/);
  }
});
