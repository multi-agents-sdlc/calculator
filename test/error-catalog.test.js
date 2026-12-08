import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { checkCatalog, checkMessageSafety } from "../src/catalog-guard.js";
import {
  ERROR_CATALOG,
  ERROR_CODES,
  InputError,
  SUPPORTED_OPERATORS,
  SUPPORTED_OPERATORS_TEXT,
  formatErrorMessage,
  isKnownErrorCode,
  messageFor,
  sanitizeForDisplay,
  toPublicError,
} from "../src/index.js";

/** Casos mínimos exigidos pela task: cada um tem de existir no catálogo. */
const REQUIRED_CASES = [
  { label: "operando não numérico", code: ERROR_CODES.OPERAND_NOT_NUMERIC },
  { label: "operando vazio", code: ERROR_CODES.OPERAND_EMPTY },
  { label: "operador vazio", code: ERROR_CODES.OPERATOR_EMPTY },
  { label: "operador inexistente/não suportado", code: ERROR_CODES.OPERATOR_UNSUPPORTED },
  { label: "divisão por zero", code: ERROR_CODES.DIVISION_BY_ZERO },
];

describe("catálogo de mensagens de erro", () => {
  it("tem condição de deteção e mensagem para todos os casos mínimos", () => {
    for (const { label, code } of REQUIRED_CASES) {
      const entry = ERROR_CATALOG[code];

      assert.ok(entry, `caso "${label}" ausente do catálogo (${code})`);
      assert.equal(typeof entry.condition, "string");
      assert.ok(entry.condition.trim().length > 0, `caso "${label}" sem condição de deteção`);
      assert.equal(typeof entry.template, "string");
      assert.ok(entry.template.trim().length > 0, `caso "${label}" sem mensagem`);
    }
  });

  it("é imutável — todas as entradas estão congeladas em estrutura", () => {
    assert.ok(Object.isFrozen(ERROR_CATALOG));
    assert.ok(Object.isFrozen(ERROR_CODES));
    assert.ok(Object.isFrozen(SUPPORTED_OPERATORS));
  });

  it("passa a guarda de redação (sem stack trace, sem jargão, com ação sugerida)", () => {
    assert.deepEqual(checkCatalog(), []);
  });

  it("não expõe detalhes internos em nenhuma mensagem renderizada", () => {
    for (const code of Object.values(ERROR_CODES)) {
      const rendered = formatErrorMessage(ERROR_CATALOG[code].template, {
        field: "segundo operando",
        operator: "#",
      });

      assert.match(rendered, /[.!?]$/, `${code} deve terminar com pontuação`);
      assert.doesNotMatch(rendered, /\{[a-z]+\}/i, `${code} tem placeholder por preencher`);
      assert.doesNotMatch(rendered, /stack|trace|exception/i, `${code} expõe detalhe interno`);
      assert.doesNotMatch(rendered, /E_[A-Z_]+/, `${code} expõe código interno`);
      assert.doesNotMatch(rendered, /\b(NaN|undefined|null)\b/, `${code} expõe tipo de dados`);
      assert.doesNotMatch(rendered, /\b[A-Za-z]+Error\b/, `${code} expõe nome de exceção`);
    }
  });

  it("lista explicitamente os operadores suportados quando o operador é inválido", () => {
    const message = messageFor(ERROR_CODES.OPERATOR_UNSUPPORTED, { operator: "%" });

    for (const operator of SUPPORTED_OPERATORS) {
      assert.ok(message.includes(operator), `mensagem não lista o operador "${operator}"`);
    }

    assert.ok(message.includes(SUPPORTED_OPERATORS_TEXT));
    assert.ok(message.includes("%"), "mensagem deve identificar o operador introduzido");
  });

  it("lista os operadores suportados também quando o operador está vazio", () => {
    const message = messageFor(ERROR_CODES.OPERATOR_EMPTY);

    for (const operator of SUPPORTED_OPERATORS) {
      assert.ok(message.includes(operator), `mensagem não lista o operador "${operator}"`);
    }
  });

  it("cai no fallback seguro para códigos desconhecidos", () => {
    const message = messageFor("E_INEXISTENTE");

    assert.equal(message, messageFor(ERROR_CODES.UNEXPECTED));
    assert.equal(isKnownErrorCode("E_INEXISTENTE"), false);
    assert.equal(isKnownErrorCode(ERROR_CODES.DIVISION_BY_ZERO), true);
  });

  it("higieniza o valor ecoado do utilizador", () => {
    assert.equal(sanitizeForDisplay("%"), "%");
    assert.equal(sanitizeForDisplay("  abc\tdef\n "), "abc def");
    assert.equal(sanitizeForDisplay(undefined), "");
    assert.equal(sanitizeForDisplay("x".repeat(50)).length, 25);
  });

  it("aceita mensagens amigáveis e rejeita mensagens técnicas", () => {
    assert.deepEqual(checkMessageSafety(messageFor(ERROR_CODES.DIVISION_BY_ZERO)), []);
    assert.ok(checkMessageSafety("TypeError: x is not a number").length > 0);
    assert.ok(checkMessageSafety("Erro na linha 12 do stack").length > 0);
    assert.ok(checkMessageSafety("Divisão inválida.").length > 0, "mensagem sem ação sugerida");
  });
});

describe("contrato público de erro", () => {
  it("expõe apenas { code, message } a partir de InputError", () => {
    const error = new InputError(ERROR_CODES.DIVISION_BY_ZERO);
    const publicError = toPublicError(error);

    assert.deepEqual(publicError, {
      code: ERROR_CODES.DIVISION_BY_ZERO,
      message: messageFor(ERROR_CODES.DIVISION_BY_ZERO),
    });
    assert.deepEqual(Object.keys(publicError).sort(), ["code", "message"]);
  });

  it("mapeia falhas inesperadas para o fallback sem vazar stack trace", () => {
    const boom = new TypeError("Cannot read properties of undefined");
    const publicError = toPublicError(boom);
    const serialized = JSON.stringify(publicError);

    assert.deepEqual(publicError, {
      code: ERROR_CODES.UNEXPECTED,
      message: messageFor(ERROR_CODES.UNEXPECTED),
    });
    assert.ok(!serialized.includes("TypeError"));
    assert.ok(!serialized.includes("stack"));
    assert.ok(!serialized.includes("undefined"));
  });

  it("classifica códigos desconhecidos como falha inesperada", () => {
    const error = new InputError("E_DESCONHECIDO");

    assert.equal(error.code, ERROR_CODES.UNEXPECTED);
    assert.equal(error.message, messageFor(ERROR_CODES.UNEXPECTED));
  });
});
