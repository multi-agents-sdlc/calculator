/**
 * Testes das operações de adição e subtração, tanto nas funções puras como no
 * fluxo interativo do menu (escolha da opção → dois operandos → resultado).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  OPERATIONS,
  add,
  applyOperation,
  subtract,
} from '../src/operations.js';
import { MENU_ITEMS, createSession, menuText } from '../src/session.js';

/**
 * Corre uma sessão completa, devolvendo o texto escrito e o estado final.
 *
 * @param {string[]} lines
 */
function runSession(lines) {
  const chunks = [];
  const session = createSession({ write: (text) => chunks.push(text) });
  session.start();

  const statuses = lines.map((line) => session.submit(line).status);

  return { output: chunks.join(''), session, statuses };
}

test('menu apresenta adição, subtração, restantes operações e saída', () => {
  assert.deepEqual(
    MENU_ITEMS.map((item) => item.label),
    ['Adição', 'Subtração', 'Multiplicação', 'Divisão', 'Sair'],
  );

  const text = menuText();
  for (const entry of ['1) Adição', '2) Subtração', '3) Multiplicação', '4) Divisão', '5) Sair']) {
    assert.ok(text.includes(entry), `menu deve conter "${entry}"`);
  }
});

test('add soma valores positivos', () => {
  assert.equal(add(2, 3), 5);
  assert.equal(add(0, 7), 7);
  assert.equal(add(1.5, 2.5), 4);
});

test('subtract subtrai valores positivos', () => {
  assert.equal(subtract(7, 2), 5);
  assert.equal(subtract(2, 7), -5);
  assert.equal(subtract(5, 5), 0);
});

test('add e subtract calculam corretamente com valores negativos e zero', () => {
  assert.equal(add(-2, -3), -5);
  assert.equal(add(-2, 3), 1);
  assert.equal(add(3, -2), 1);
  assert.equal(add(-0, 0), 0);

  assert.equal(subtract(-2, -3), 1);
  assert.equal(subtract(-2, 3), -5);
  assert.equal(subtract(3, -2), 5);
  assert.equal(subtract(0, -5), 5);
  assert.equal(subtract(-5, 0), -5);
  assert.equal(subtract(0, 0), 0);
});

test('adição e subtração evitam ruído de vírgula flutuante', () => {
  assert.equal(add(0.1, 0.2), 0.3);
  assert.equal(subtract(0.3, 0.1), 0.2);
});

test('applyOperation despacha adição e subtração', () => {
  assert.equal(applyOperation(OPERATIONS.ADDITION, 2, 3), 5);
  assert.equal(applyOperation(OPERATIONS.SUBTRACTION, 7, 2), 5);
  assert.equal(applyOperation(OPERATIONS.SUBTRACTION, -7, -2), -5);
  assert.throws(() => applyOperation('modulo', 1, 1), RangeError);
});

test('fluxo do menu: adição 2 + 3 apresenta 5 e volta ao menu', () => {
  const { output, statuses, session } = runSession(['1', '2', '3']);

  assert.deepEqual(statuses, ['running', 'running', 'running']);
  assert.ok(output.includes('Adição\n'));
  assert.ok(output.includes('Primeiro número: '));
  assert.ok(output.includes('Segundo número: '));
  assert.ok(output.includes('Resultado: 5\n'));
  assert.ok(output.endsWith('Opção: ') || output.endsWith('Opção:'), 'deve voltar a pedir opção');
  assert.equal(session.hasExited, false);
});

test('fluxo do menu: subtração 7 - 2 apresenta 5', () => {
  const { output } = runSession(['2', '7', '2']);

  assert.ok(output.includes('Subtração\n'));
  assert.ok(output.includes('Resultado: 5\n'));
});

test('fluxo do menu: adição e subtração com negativos e zero', () => {
  assert.ok(runSession(['1', '-2', '-3']).output.includes('Resultado: -5\n'));
  assert.ok(runSession(['1', '-2', '3']).output.includes('Resultado: 1\n'));
  assert.ok(runSession(['2', '-3', '-3']).output.includes('Resultado: 0\n'));
  assert.ok(runSession(['2', '2', '7']).output.includes('Resultado: -5\n'));
  assert.ok(runSession(['1', '0', '0']).output.includes('Resultado: 0\n'));
  assert.ok(runSession(['2', '0', '5']).output.includes('Resultado: -5\n'));
});

test('fluxo do menu: operandos decimais com ponto e vírgula', () => {
  assert.ok(runSession(['1', '0.1', '0.2']).output.includes('Resultado: 0.3\n'));
  assert.ok(runSession(['2', '0,5', '0,5']).output.includes('Resultado: 0\n'));
});

test('sessão aceita várias operações seguidas', () => {
  const { output, session } = runSession(['1', '2', '3', '2', '7', '2']);

  assert.equal(output.match(/Resultado: 5\n/g)?.length, 2);
  assert.equal(session.hasExited, false);
});

test('opção de menu inválida mostra erro sem terminar a aplicação', () => {
  const { output, session, statuses } = runSession(['9', '1', '2', '3']);

  assert.equal(statuses[0], 'running');
  assert.ok(output.includes('Erro: opção "9" inválida.'));
  assert.ok(output.includes('Resultado: 5\n'));
  assert.equal(session.hasExited, false);
});

test('operando inválido mostra erro e repete o pedido sem terminar', () => {
  const { output, statuses } = runSession(['1', 'abc', '2', '3']);

  assert.deepEqual(statuses, ['running', 'running', 'running', 'running']);
  assert.ok(output.includes('Erro: "abc" não é um número válido.'));
  assert.ok(output.includes('Resultado: 5\n'));
});

test('opção de saída termina a aplicação sem erro', () => {
  const { output, session, statuses } = runSession(['5']);

  assert.deepEqual(statuses, ['exited']);
  assert.ok(output.includes('Até breve!'));
  assert.equal(session.hasExited, true);
});
