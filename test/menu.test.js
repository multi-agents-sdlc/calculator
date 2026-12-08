import assert from 'node:assert/strict';
import test from 'node:test';

import { OPERATIONS } from '../src/calculator.js';
import {
  parseCommand,
  parseOperand,
  parseOperationChoice,
  renderHelp,
  renderMenu,
} from '../src/menu.js';

test('parseCommand reconhece comandos de saída e de ajuda', () => {
  for (const token of ['s', 'S', 'sair', ' SAIR ', 'q', 'quit', 'exit']) {
    assert.equal(parseCommand(token), 'exit', `"${token}" deve ser comando de saída`);
  }
  for (const token of ['h', 'H', 'help', 'ajuda', '?']) {
    assert.equal(parseCommand(token), 'help', `"${token}" deve ser comando de ajuda`);
  }
  assert.equal(parseCommand(''), null);
  assert.equal(parseCommand('   '), null);
  assert.equal(parseCommand('1'), null);
  assert.equal(parseCommand('sair agora'), null);
});

test('parseOperationChoice distingue vazio, não numérico e inexistente', () => {
  assert.equal(parseOperationChoice('').status, 'empty');
  assert.equal(parseOperationChoice('   ').status, 'empty');
  assert.equal(parseOperationChoice('abc').status, 'not-a-number');
  assert.equal(parseOperationChoice('-1').status, 'not-a-number');
  assert.equal(parseOperationChoice('1.5').status, 'not-a-number');
  assert.equal(parseOperationChoice('99').status, 'unknown');
  assert.equal(parseOperationChoice('0').status, 'unknown');
});

test('parseOperationChoice resolve operações válidas pela ordem do menu', () => {
  OPERATIONS.forEach((operation, index) => {
    const choice = parseOperationChoice(String(index + 1));
    assert.equal(choice.status, 'ok');
    assert.equal(choice.operation?.id, operation.id);
  });
});

test('parseOperationChoice devolve mensagens de erro accionáveis', () => {
  assert.match(String(parseOperationChoice('').message), /Entrada vazia\./);
  assert.match(String(parseOperationChoice('abc').message), /Opção inválida: "abc"\./);
  assert.match(String(parseOperationChoice('9').message), /Opção inexistente: 9\./);
});

test('parseOperand aceita inteiros, decimais, vírgula e sinais', () => {
  assert.deepEqual(parseOperand('12'), { ok: true, value: 12 });
  assert.deepEqual(parseOperand(' -7 '), { ok: true, value: -7 });
  assert.deepEqual(parseOperand('3.5'), { ok: true, value: 3.5 });
  assert.deepEqual(parseOperand('2,5'), { ok: true, value: 2.5 });
  assert.deepEqual(parseOperand('+0.25'), { ok: true, value: 0.25 });
});

test('parseOperand rejeita entradas inválidas com mensagem específica', () => {
  const empty = parseOperand('');
  assert.equal(empty.ok, false);
  assert.match(String(empty.message), /operando vazio/);

  for (const token of ['abc', '1a', '1,2,3', '--1', '1e3']) {
    const parsed = parseOperand(token);
    assert.equal(parsed.ok, false, `"${token}" deve ser inválido`);
    assert.match(String(parsed.message), /não é um número válido/);
  }
});

test('renderMenu inclui operações numeradas e comandos de ajuda e saída', () => {
  const menu = renderMenu();

  OPERATIONS.forEach((operation, index) => {
    assert.match(menu, new RegExp(`${index + 1} - ${operation.label}`));
  });
  assert.match(menu, /h - ajuda/);
  assert.match(menu, /s - sair/);
});

test('renderHelp explica que "s" encerra a aplicação', () => {
  const help = renderHelp();

  assert.match(help, /s, sair, q/);
  assert.match(help, /encerra a aplicação/);
  assert.match(help, /EOF/);
});
