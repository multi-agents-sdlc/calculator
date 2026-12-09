import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { EXIT_COMMAND, FAREWELL_MESSAGE, OutcomeType, processLine } from "../src/cli.js";
import { EXPECTED_FORMAT } from "../src/messages.js";
import { ErrorCode } from "../src/result.js";

const BIN_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "calculator.js");

/**
 * Executa a calculadora como processo real, alimentando o stdin.
 * @param {string[]} inputLines
 */
function runCli(inputLines) {
  const input = inputLines.map((line) => `${line}\n`).join("");
  const result = spawnSync(process.execPath, [BIN_PATH], {
    input,
    encoding: "utf8",
    timeout: 20_000,
  });

  const lines = result.stdout.split("\n").filter((line) => line.trim() !== "");

  return { status: result.status, stdout: result.stdout, stderr: result.stderr, lines };
}

// --- processLine: decisão por linha (unidade) ---------------------------------

test("processLine devolve o resultado de uma expressão válida", () => {
  const outcome = processLine("2 + 3");

  assert.equal(outcome.type, OutcomeType.RESULT);
  assert.equal(outcome.value, 5);
  assert.equal(outcome.display, "5");
});

test("processLine formata decimais e negativos", () => {
  assert.equal(processLine("7.5 / 2").display, "3.75");
  assert.equal(processLine("-5 + 2").display, "-3");
});

test("processLine mapeia divisão por zero para mensagem de erro", () => {
  const outcome = processLine("5 / 0");

  assert.equal(outcome.type, OutcomeType.ERROR);
  assert.equal(outcome.error.code, ErrorCode.DIVISION_BY_ZERO);
  assert.match(outcome.message, /divisão por zero/i);
  assert.equal("value" in outcome, false);
});

test("processLine mapeia entrada inválida para mensagem com o formato esperado", () => {
  for (const input of ["abc + 2", "5 ^ 2", "5 +"]) {
    const outcome = processLine(input);

    assert.equal(outcome.type, OutcomeType.ERROR, `esperava erro para "${input}"`);
    assert.ok(outcome.message.includes(EXPECTED_FORMAT), `mensagem de "${input}" sem formato`);
    assert.equal(outcome.display, undefined);
  }
});

test("processLine reconhece o comando de saída sem distinguir maiúsculas", () => {
  assert.equal(EXIT_COMMAND, "sair");
  assert.equal(processLine("sair").type, OutcomeType.EXIT);
  assert.equal(processLine("  SAIR  ").type, OutcomeType.EXIT);
});

// --- Integração: ciclo de consola real ---------------------------------------

test("integração: sucesso, erro e saída mantêm a ordem e o código 0", () => {
  const { status, stderr, lines } = runCli(["2 + 3", "abc + 2", "sair"]);

  assert.equal(status, 0, `código de saída inesperado (stderr: ${stderr})`);
  assert.equal(lines.length, 3, `saídas inesperadas: ${JSON.stringify(lines)}`);
  assert.equal(lines[0], "5");
  assert.ok(lines[1].includes(EXPECTED_FORMAT), "a segunda linha deve ser o erro de formato");
  assert.equal(lines[2], FAREWELL_MESSAGE);
});

test("integração: as quatro operações, decimais e negativos", () => {
  const { status, lines } = runCli(["2 + 3", "10 - 4", "6 * 7", "9 / 3", "7.5 / 2", "-5 + 2", "sair"]);

  assert.equal(status, 0);
  assert.deepEqual(lines, ["5", "6", "42", "3", "3.75", "-3", FAREWELL_MESSAGE]);
});

test("integração: divisão por zero não interrompe a sessão", () => {
  const { status, lines } = runCli(["5 / 0", "9 / 3", "sair"]);

  assert.equal(status, 0);
  assert.equal(lines.length, 3);
  assert.match(lines[0], /divisão por zero/i);
  assert.doesNotMatch(lines[0], /\b0\b.*resultado/i);
  assert.equal(lines[1], "3", "a aplicação deve continuar disponível após o erro");
  assert.equal(lines[2], FAREWELL_MESSAGE);
});

test("integração: operador desconhecido e operandos em falta mantêm a sessão ativa", () => {
  const { status, lines } = runCli(["5 ^ 2", "5 +", "2 + 2", "sair"]);

  assert.equal(status, 0);
  assert.equal(lines.length, 4);
  assert.ok(lines[0].includes(EXPECTED_FORMAT));
  assert.ok(lines[1].includes(EXPECTED_FORMAT));
  assert.equal(lines[2], "4");
  assert.equal(lines[3], FAREWELL_MESSAGE);
});

test("integração: EOF (Ctrl+D) termina com código 0", () => {
  const { status, lines } = runCli(["9 / 3"]);

  assert.equal(status, 0);
  assert.deepEqual(lines, ["3", FAREWELL_MESSAGE]);
});

test("integração: EOF sem qualquer entrada termina com código 0", () => {
  const { status, lines } = runCli([]);

  assert.equal(status, 0);
  assert.deepEqual(lines, [FAREWELL_MESSAGE]);
});
