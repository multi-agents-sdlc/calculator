#!/usr/bin/env node
/**
 * Verificação de módulos e da forma da API pública.
 *
 * Equivalente leve a um typecheck (o projeto é JavaScript ESM sem build):
 * garante que todos os módulos carregam e expõem o contrato usado pelos testes
 * e pela consola. Executa com `npm run check`.
 */

import assert from "node:assert/strict";

import * as cli from "../src/cli.js";
import * as format from "../src/format.js";
import * as messages from "../src/messages.js";
import * as operations from "../src/operations.js";
import * as parser from "../src/parser.js";
import * as result from "../src/result.js";

const expectedExports = new Map([
  [cli, ["EXIT_COMMAND", "FAREWELL_MESSAGE", "OutcomeType", "processLine", "runSession"]],
  [format, ["formatNumber"]],
  [messages, ["EXPECTED_FORMAT", "FALLBACK_MESSAGE", "messageFor"]],
  [operations, ["OPERATORS", "SUPPORTED_OPERATORS", "add", "subtract", "multiply", "divide", "calculate"]],
  [parser, ["isNumberToken", "parseExpression"]],
  [result, ["ErrorCode", "CalculationError", "success", "failure", "isSuccess", "isFailure"]],
]);

for (const [module, names] of expectedExports) {
  for (const name of names) {
    assert.ok(name in module, `Export em falta: ${name}`);
  }
}

assert.deepEqual(operations.SUPPORTED_OPERATORS, ["+", "-", "*", "/"]);

const smoke = operations.calculate(7.5, "/", 2);
assert.equal(smoke.ok, true);
assert.equal(format.formatNumber(smoke.value), "3.75");

const divisionByZero = operations.calculate(5, "/", 0);
assert.equal(divisionByZero.ok, false);
assert.equal(divisionByZero.error.code, result.ErrorCode.DIVISION_BY_ZERO);

assert.equal(cli.processLine("2 + 3").display, "5");
assert.equal(cli.processLine(cli.EXIT_COMMAND).type, cli.OutcomeType.EXIT);

console.log("OK: módulos carregados e contrato da API verificado.");
