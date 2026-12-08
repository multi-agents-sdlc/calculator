import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ERROR_CATALOG,
  ERROR_CODES,
  SUPPORTED_OPERATORS,
  messageFor,
} from '../src/errorCatalog.js';
import { assertFriendlyMessage } from './support/friendlyMessage.js';

const REQUIRED_CODES = [
  ERROR_CODES.OPERANDO_VAZIO,
  ERROR_CODES.VALOR_NAO_NUMERICO,
  ERROR_CODES.OPERADOR_VAZIO,
  ERROR_CODES.OPERADOR_INVALIDO,
  ERROR_CODES.DIVISAO_POR_ZERO,
];

test('catálogo cobre todos os casos mínimos de erro', () => {
  for (const code of REQUIRED_CODES) {
    assert.equal(typeof ERROR_CATALOG[code], 'string', `falta mensagem para ${code}`);
  }
});

test('todas as mensagens do catálogo são amigáveis e sem detalhes internos', () => {
  for (const [code, message] of Object.entries(ERROR_CATALOG)) {
    assertFriendlyMessage(message, { label: `mensagem de ${code}` });
  }
});

test('messageFor devolve exatamente o texto do catálogo', () => {
  for (const code of REQUIRED_CODES) {
    assert.equal(messageFor(code), ERROR_CATALOG[code]);
  }
});

test('mensagem de operador inválido identifica o operador e lista os suportados', () => {
  const messages = [ERROR_CATALOG[ERROR_CODES.OPERADOR_INVALIDO], ERROR_CATALOG[ERROR_CODES.OPERADOR_VAZIO]];

  for (const message of messages) {
    for (const operator of SUPPORTED_OPERATORS) {
      assert.ok(message.includes(operator), `a mensagem deve listar o operador ${operator}: ${message}`);
    }
  }

  assert.match(ERROR_CATALOG[ERROR_CODES.OPERADOR_INVALIDO], /não é suportado|inválid/i);
});

test('mensagem de operando não numérico pede um valor numérico', () => {
  assert.match(ERROR_CATALOG[ERROR_CODES.VALOR_NAO_NUMERICO], /numéric/i);
});

test('mensagem de divisão por zero diz que não é possível dividir por zero', () => {
  assert.match(ERROR_CATALOG[ERROR_CODES.DIVISAO_POR_ZERO], /não é possível dividir por zero/i);
});

test('mensagem de campo vazio indica preenchimento obrigatório', () => {
  assert.match(ERROR_CATALOG[ERROR_CODES.OPERANDO_VAZIO], /preench/i);
});

test('catálogo de operadores suportados é estável e sem duplicados', () => {
  assert.deepEqual([...SUPPORTED_OPERATORS], ['+', '-', '*', '/']);
  assert.equal(new Set(SUPPORTED_OPERATORS).size, SUPPORTED_OPERATORS.length);
});
