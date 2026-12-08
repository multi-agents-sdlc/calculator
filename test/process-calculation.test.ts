import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  failureOutcome,
  formatNumber,
  handleInputLine,
  processCalculation,
  type Logger,
  type Outcome,
} from "../src/application/process-calculation.js";
import { GENERIC_ERROR_MESSAGE, SUPPORTED_OPERATORS } from "../src/domain/messages.js";

interface RecordingLogger extends Logger {
  readonly calls: { message: string; detail: unknown }[];
}

function createLogger(): RecordingLogger {
  const calls: { message: string; detail: unknown }[] = [];
  return {
    calls,
    error: (message, detail) => {
      calls.push({ message, detail });
    },
  };
}

function assertNoInternals(message: string): void {
  assert.doesNotMatch(message, /\bError\b/);
  assert.doesNotMatch(message, /stack/i);
  assert.doesNotMatch(message, /\sat\s+\w+/);
  assert.doesNotMatch(message, /TypeError|RangeError|CalculationError/);
}

function expectError(outcome: Outcome): Extract<Outcome, { status: "error" }> {
  assert.equal(outcome.status, "error");
  return outcome as Extract<Outcome, { status: "error" }>;
}

function expectOk(outcome: Outcome): Extract<Outcome, { status: "ok" }> {
  assert.equal(outcome.status, "ok");
  return outcome as Extract<Outcome, { status: "ok" }>;
}

describe("processCalculation (fronteira de erro)", () => {
  it("devolve o resultado para operações válidas", () => {
    const logger = createLogger();
    const outcome = expectOk(
      processCalculation({ left: "2", operator: "+", right: "3" }, logger),
    );

    assert.equal(outcome.value, 5);
    assert.equal(outcome.message, "5");
    assert.equal(logger.calls.length, 0);
  });

  it("converte texto não numérico em mensagem amigável", () => {
    const logger = createLogger();
    const outcome = expectError(
      processCalculation({ left: "abc", operator: "+", right: "3" }, logger),
    );

    assert.equal(outcome.code, "INVALID_OPERAND");
    assert.match(outcome.message, /num[eé]rico/i);
    assert.doesNotMatch(outcome.message, /abc/);
    assertNoInternals(outcome.message);
    assert.equal(logger.calls.length, 0, "erros de validação não são falhas internas");
  });

  it("converte campos vazios em mensagem de preenchimento obrigatório", () => {
    for (const input of [
      { left: "", operator: "+", right: "3" },
      { left: "2", operator: "+", right: "   " },
      { left: "2", operator: "", right: "3" },
    ]) {
      const outcome = expectError(processCalculation(input));
      assert.equal(outcome.code, "MISSING_INPUT");
      assertNoInternals(outcome.message);
    }
  });

  it("identifica operador inválido e lista os operadores suportados", () => {
    for (const operator of ["%", "abc"]) {
      const outcome = expectError(
        processCalculation({ left: "5", operator, right: "3" }),
      );

      assert.equal(outcome.code, "INVALID_OPERATOR");
      assertNoInternals(outcome.message);
      assert.doesNotMatch(outcome.message, new RegExp(`"${operator}"`));
      for (const supported of SUPPORTED_OPERATORS) {
        assert.ok(
          outcome.message.includes(supported),
          `mensagem deve listar o operador "${supported}"`,
        );
      }
    }
  });

  it("comunica a divisão por zero sem propagar exceção", () => {
    let outcome: Outcome | undefined;
    assert.doesNotThrow(() => {
      outcome = processCalculation({ left: "5", operator: "/", right: "0" });
    });

    const error = expectError(outcome as Outcome);
    assert.equal(error.code, "DIVISION_BY_ZERO");
    assert.match(error.message, /zero/i);
    assertNoInternals(error.message);
  });

  it("converte falhas não mapeadas em mensagem genérica e registo interno", () => {
    const logger = createLogger();
    const outcome = expectError(failureOutcome(new TypeError("kaboom"), logger));

    assert.equal(outcome.code, "UNEXPECTED");
    assert.equal(outcome.message, GENERIC_ERROR_MESSAGE);
    assertNoInternals(outcome.message);
    assert.doesNotMatch(outcome.message, /kaboom/);
    assert.equal(logger.calls.length, 1, "detalhe técnico vai para o registo interno");
    assert.ok(logger.calls[0]?.detail instanceof TypeError);
  });

  it("nunca lança, independentemente da entrada", () => {
    const inputs = ["", "   ", "abc", "2 +", "+ 3", "2 + 3 + 4", "2 / 0", "0 / 0", "%"];

    for (const line of inputs) {
      assert.doesNotThrow(() => handleInputLine(line), `entrada inesperada: "${line}"`);
      const outcome = handleInputLine(line);
      assert.equal(outcome.status, "error");
      assertNoInternals(outcome.message);
    }
  });
});

describe("handleInputLine", () => {
  it("aceita o formato espaçado e o formato compacto", () => {
    assert.equal(expectOk(handleInputLine("2 + 3")).value, 5);
    assert.equal(expectOk(handleInputLine("  2   *   4 ")).value, 8);
    assert.equal(expectOk(handleInputLine("2+3")).value, 5);
    assert.equal(expectOk(handleInputLine("10/4")).value, 2.5);
  });

  it("aceita vírgula como separador decimal", () => {
    assert.equal(expectOk(handleInputLine("1,5 + 2,5")).value, 4);
  });

  it("assinala formato inválido quando faltam componentes", () => {
    const outcome = expectError(handleInputLine("2 +"));
    assert.equal(outcome.code, "INVALID_INPUT_FORMAT");
    assertNoInternals(outcome.message);
  });

  it("não transporta estado entre tentativas", () => {
    const logger = createLogger();

    expectError(handleInputLine("abc + 3", logger));
    expectError(handleInputLine("5 % 3", logger));
    expectError(handleInputLine("5 / 0", logger));

    const outcome = expectOk(handleInputLine("2 + 3", logger));
    assert.equal(outcome.value, 5);
    assert.equal(outcome.message, "5");
    assert.equal(logger.calls.length, 0);
  });
});

describe("formatNumber", () => {
  it("evita ruído de vírgula flutuante e valores negativos a zero", () => {
    assert.equal(formatNumber(5), "5");
    assert.equal(formatNumber(-0), "0");
    assert.equal(formatNumber(0.1 + 0.2), "0.3");
    assert.equal(formatNumber(10 / 3), "3.33333333333");
  });
});
