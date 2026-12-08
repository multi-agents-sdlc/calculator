import test from 'node:test';
import assert from 'node:assert/strict';

import { formatMenu } from '../src/menu.js';
import {
  EMPTY_INPUT_MESSAGE,
  FAREWELL_MESSAGE,
  createSession,
} from '../src/session.js';

/** Sessão com um coletor de linhas, para inspecionar o que seria impresso. */
function setup() {
  const lines = [];
  const session = createSession({ write: (line = '') => lines.push(line) });
  return { session, lines };
}

test('ao arrancar a sessão imprime o menu principal', () => {
  const { session, lines } = setup();

  session.start();

  assert.equal(lines.length, 1);
  assert.equal(lines[0], formatMenu());
  assert.ok(lines[0].includes('Operações disponíveis:'));
  assert.ok(lines[0].includes('encerra a aplicação'));
  assert.equal(session.isActive(), true);
});

test('o comando de ajuda reimprime o menu sem alterar o estado da sessão', () => {
  const { session, lines } = setup();

  session.start();
  const status = session.handleLine('ajuda');

  assert.equal(status, 'continue');
  assert.equal(session.isActive(), true);
  assert.equal(lines.length, 2);
  assert.equal(lines[1], formatMenu());
});

test('suporta N cálculos consecutivos numa única execução', () => {
  const { session, lines } = setup();
  const inputs = [
    'soma 2 3',
    'subtracao 10 4',
    'multiplicacao 3 7',
    'divisao 10 4',
    '+ 1,5 2',
  ];

  session.start();
  for (const input of inputs) {
    assert.equal(session.handleLine(input), 'continue', input);
  }

  assert.deepEqual(lines.slice(1), ['= 5', '= 6', '= 21', '= 2.5', '= 3.5']);
  assert.equal(session.isActive(), true);
});

test('entrada vazia informa e mantém a sessão à espera de novo comando', () => {
  const { session, lines } = setup();

  session.start();
  for (const input of ['', '   ', '\t']) {
    assert.equal(session.handleLine(input), 'continue');
  }

  assert.deepEqual(lines.slice(1), [EMPTY_INPUT_MESSAGE, EMPTY_INPUT_MESSAGE, EMPTY_INPUT_MESSAGE]);
  assert.equal(session.isActive(), true);
});

test('comando desconhecido apresenta erro claro e a sessão continua', () => {
  const { session, lines } = setup();

  session.start();
  assert.equal(session.handleLine('potencia 2 3'), 'continue');
  assert.equal(session.handleLine('blah'), 'continue');

  assert.match(lines[1], /^Comando desconhecido: "potencia"\. Use "ajuda" para ver o menu\.$/);
  assert.match(lines[2], /^Comando desconhecido: "blah"\./);
  assert.equal(session.isActive(), true);
});

test('operandos inválidos apresentam erro claro e a sessão continua', () => {
  const { session, lines } = setup();

  session.start();
  assert.equal(session.handleLine('soma 2 abc'), 'continue');
  assert.equal(session.handleLine('soma 2'), 'continue');

  assert.match(lines[1], /^Operando inválido: "abc"\./);
  assert.match(lines[1], /Sintaxe: soma <a> <b>\.$/);
  assert.match(lines[2], /^Número de operandos inválido para "soma": esperados 2, recebidos 1\./);
  assert.equal(session.isActive(), true);
});

test('erro de domínio é apresentado sem terminar a sessão', () => {
  const { session, lines } = setup();

  session.start();
  assert.equal(session.handleLine('divisao 1 0'), 'continue');
  assert.equal(session.handleLine('soma 1 1'), 'continue');

  assert.equal(lines[1], 'Erro: Não é possível dividir por zero.');
  assert.equal(lines[2], '= 2');
  assert.equal(session.isActive(), true);
});

test('o comando de encerramento despede-se e termina a sessão', () => {
  const { session, lines } = setup();

  session.start();
  assert.equal(session.handleLine('sair'), 'exit');

  assert.equal(lines.at(-1), FAREWELL_MESSAGE);
  assert.equal(session.isActive(), false);
});

test('linhas submetidas depois do encerramento não produzem output', () => {
  const { session, lines } = setup();

  session.start();
  session.handleLine('sair');
  const afterExitLines = lines.length;

  for (const input of ['soma 1 1', 'ajuda', 'sair']) {
    assert.equal(session.handleLine(input), 'exit');
  }

  assert.equal(lines.length, afterExitLines);
  assert.equal(lines.filter((line) => line === FAREWELL_MESSAGE).length, 1);
});

test('fim de input encerra a sessão de forma limpa e sem despedida duplicada', () => {
  const { session, lines } = setup();

  session.start();
  assert.equal(session.endOfInput(), 'exit');
  assert.equal(session.isActive(), false);
  assert.equal(lines.filter((line) => line === FAREWELL_MESSAGE).length, 1);

  session.endOfInput();
  assert.equal(lines.filter((line) => line === FAREWELL_MESSAGE).length, 1);
});
