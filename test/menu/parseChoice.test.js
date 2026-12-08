import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  IntentType,
  MenuChoiceError,
  parseMenuChoice,
} from '../../src/menu/parseChoice.js';
import { OPERATIONS, formatHelp } from '../../src/menu/catalog.js';

/** @param {string} label @returns {void} */
function assertOperationIntent(intent, expectedId) {
  assert.equal(intent.type, IntentType.OPERATION);
  assert.equal(intent.operationId, expectedId);
  assert.equal(intent.operation.id, expectedId);
}

describe('parseMenuChoice - operações válidas', () => {
  for (const operation of OPERATIONS) {
    test(`aceita a opção ${operation.id} (${operation.label})`, () => {
      const intent = parseMenuChoice(String(operation.id));
      assertOperationIntent(intent, operation.id);
      assert.equal(intent.operation.key, operation.key);
    });
  }

  test('normaliza espaços, maiúsculas e acentos antes de validar', () => {
    assertOperationIntent(parseMenuChoice('   2   '), 2);
    assertOperationIntent(parseMenuChoice('\t4\n'), 4);
    assert.equal(parseMenuChoice('AJUDA').type, IntentType.HELP);
    assert.equal(parseMenuChoice('  Ajuda ').type, IntentType.HELP);
    assert.equal(parseMenuChoice('Sair').type, IntentType.EXIT);
    assert.equal(parseMenuChoice('  SAIR   ').type, IntentType.EXIT);
  });

  test('aceita inteiros com sinal e zeros à esquerda dentro do intervalo', () => {
    assertOperationIntent(parseMenuChoice('+3'), 3);
    assertOperationIntent(parseMenuChoice('01'), 1);
  });

  test('respeita um catálogo de operações diferente', () => {
    const onlyAdd = [OPERATIONS[0]];
    assertOperationIntent(parseMenuChoice('1', { operations: onlyAdd }), 1);

    const intent = parseMenuChoice('2', { operations: onlyAdd });
    assert.equal(intent.type, IntentType.ERROR);
    assert.equal(intent.code, MenuChoiceError.OUT_OF_RANGE);
    assert.match(intent.message, /\(1\)/);
  });
});

describe('parseMenuChoice - comandos', () => {
  for (const alias of ['ajuda', 'help', 'h', '?', 'Ajuda', 'HELP']) {
    test(`reconhece o comando de ajuda "${alias}"`, () => {
      const intent = parseMenuChoice(alias);
      assert.equal(intent.type, IntentType.HELP);
      assert.equal(intent.input, intent.input.toLowerCase());
    });
  }

  for (const alias of ['sair', 'exit', 'quit', 'q', 'Sair', 'QUIT']) {
    test(`reconhece o comando de saída "${alias}"`, () => {
      const intent = parseMenuChoice(alias);
      assert.equal(intent.type, IntentType.EXIT);
    });
  }

  test('o texto de ajuda lista operações e a forma de sair', () => {
    const text = formatHelp();
    for (const operation of OPERATIONS) {
      assert.match(text, new RegExp(`${operation.id}\\)`));
    }
    assert.match(text, /sair/);
  });
});

describe('parseMenuChoice - entradas inválidas', () => {
  test('rejeita entrada vazia ou só com espaços', () => {
    for (const raw of ['', '   ', '\t', '\n', ' \r\n ']) {
      const intent = parseMenuChoice(raw);
      assert.equal(intent.type, IntentType.ERROR);
      assert.equal(intent.code, MenuChoiceError.EMPTY_INPUT);
      assert.match(intent.message, /Não introduziu nada/);
      assert.match(intent.message, /"ajuda"/);
      assert.match(intent.message, /"sair"/);
    }
  });

  test('rejeita texto não numérico com mensagem clara', () => {
    for (const raw of ['somar', 'abc', 'um', '--1', '1e', 'somar 1 2']) {
      const intent = parseMenuChoice(raw);
      assert.equal(intent.type, IntentType.ERROR);
      assert.equal(intent.code, MenuChoiceError.NOT_A_NUMBER);
      assert.match(intent.message, /Entrada inválida/);
      assert.match(intent.message, /1-4/);
    }
  });

  test('rejeita números fora do intervalo', () => {
    for (const raw of ['0', '5', '9', '99', '-1', '1000']) {
      const intent = parseMenuChoice(raw);
      assert.equal(intent.type, IntentType.ERROR);
      assert.equal(intent.code, MenuChoiceError.OUT_OF_RANGE);
      assert.match(intent.message, /Opção inválida/);
    }
  });

  test('rejeita números não inteiros', () => {
    for (const raw of ['1.5', '1,5', '2.0', '1e2', '.5']) {
      const intent = parseMenuChoice(raw);
      assert.equal(intent.type, IntentType.ERROR);
      assert.equal(intent.code, MenuChoiceError.NOT_AN_INTEGER);
      assert.match(intent.message, /números inteiros/);
    }
  });

  test('rejeita valores que não são texto sem lançar excepção', () => {
    for (const raw of [undefined, null, 42, {}, [], Symbol('x'), () => {}]) {
      const intent = parseMenuChoice(raw);
      assert.equal(intent.type, IntentType.ERROR);
      assert.equal(intent.code, MenuChoiceError.INVALID_INPUT);
      assert.equal(intent.input, '');
    }
  });

  test('trunca entradas muito longas na mensagem de erro', () => {
    const intent = parseMenuChoice('x'.repeat(120));
    assert.equal(intent.type, IntentType.ERROR);
    assert.ok(intent.message.includes('...'));
    assert.ok(intent.message.length < 200);
  });

  test('nunca lança excepções para entradas arbitrárias', () => {
    const samples = [
      '0x10',
      '  7 ',
      'NaN',
      'Infinity',
      'null',
      'undefined',
      'sair;rm -rf /',
      'Ⅳ',
      '𝟙',
      '\u0000',
      '1\u00002',
    ];
    for (const raw of samples) {
      assert.doesNotThrow(() => parseMenuChoice(raw));
      const intent = parseMenuChoice(raw);
      assert.ok(['operation', 'help', 'exit', 'error'].includes(intent.type));
      if (intent.type === IntentType.ERROR) {
        assert.ok(intent.message.length > 0);
      }
    }
  });
});
