import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_DISPLAY_LIMIT,
  DEFAULT_MAX_EXPRESSION_WIDTH,
  EMPTY_HISTORY_MESSAGE,
  describeOmittedEntries,
  formatHistory,
  truncateExpression,
} from '../src/history-format.js';

const ANSI_PATTERN = /\u001B\[/;
const COLUMN_SEPARATOR = '  ';

function makeEntries(count) {
  return Array.from({ length: count }, (_, position) => ({
    index: position + 1,
    expression: `1+${position + 1}`,
    result: String(position + 1),
  }));
}

function dataLines(output) {
  return output.split('\n').filter((line) => /^\s*\d+\s/.test(line));
}

function rowIndex(line) {
  return Number(line.trimStart().split(/\s+/)[0]);
}

test('alinhar as colunas de índice, expressão e resultado verticalmente', () => {
  const entries = [
    { index: 1, expression: '2+3', result: '5' },
    { index: 2, expression: '1/3', result: '0.333333333333' },
    { index: 10, expression: '(10-4)/3*2', result: '4' },
  ];

  const lines = formatHistory(entries).split('\n');
  const header = lines[0];
  const rows = lines.slice(2);

  assert.equal(rows.length, entries.length);

  const indexWidth = Math.max('#'.length, ...entries.map((entry) => String(entry.index).length));
  const expressionStart = indexWidth + COLUMN_SEPARATOR.length;
  const resultEnd = header.length;

  entries.forEach((entry, position) => {
    const row = rows[position];

    assert.equal(row.length, resultEnd, `linha com largura diferente: ${JSON.stringify(row)}`);
    assert.equal(
      row.slice(expressionStart, expressionStart + entry.expression.length),
      entry.expression,
      'a expressão deve começar sempre na mesma coluna',
    );
    assert.equal(
      row.slice(resultEnd - entry.result.length, resultEnd),
      entry.result,
      'o resultado deve terminar sempre na mesma coluna',
    );
  });
});

test('apresentar as 20 entradas mais recentes e indicar as omitidas', () => {
  const entries = makeEntries(25);
  const output = formatHistory(entries);
  const rows = dataLines(output);

  assert.equal(rows.length, DEFAULT_DISPLAY_LIMIT);
  assert.equal(rowIndex(rows[0]), 6, 'deve preservar a numeração original');
  assert.equal(rowIndex(rows[rows.length - 1]), 25);
  assert.match(output, /20 de 25 entradas/);
  assert.match(output, /5 entradas anteriores não apresentadas/);
});

test('não indicar entradas omitidas quando todas cabem na apresentação', () => {
  const output = formatHistory(makeEntries(3));

  assert.doesNotMatch(output, /entradas anteriores não apresentadas/);
  assert.equal(dataLines(output).length, 3);
});

test('apresentar apenas as N entradas mais recentes mantendo a numeração original', () => {
  const output = formatHistory(makeEntries(7), { displayLimit: 3 });
  const rows = dataLines(output);

  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map(rowIndex), [5, 6, 7]);
  assert.match(output, /4 entradas anteriores não apresentadas/);
});

test('truncar expressões longas com … mantendo o texto completo em memória', () => {
  const expression = '1+'.repeat(100);
  assert.equal(expression.length, 200);

  const entries = [{ index: 1, expression, result: '5' }];
  const output = formatHistory(entries);
  const [row] = dataLines(output);
  const presented = truncateExpression(expression);

  assert.equal(presented.length, DEFAULT_MAX_EXPRESSION_WIDTH);
  assert.ok(presented.endsWith('…'));
  assert.ok(row.includes(presented));
  assert.ok(!row.includes(expression), 'a expressão completa não deve aparecer na listagem');
  assert.equal(entries[0].expression, expression, 'o histórico em memória mantém o texto completo');
});

test('respeitar a largura máxima configurável da expressão', () => {
  const entries = [{ index: 1, expression: '1234567890', result: '10' }];
  const output = formatHistory(entries, { maxExpressionWidth: 5 });
  const [row] = dataLines(output);

  assert.ok(row.includes('1234…'));
  assert.ok(!row.includes('1234567890'));
});

test('apresentar a mensagem própria quando não existem cálculos', () => {
  assert.equal(formatHistory([]), EMPTY_HISTORY_MESSAGE);
  assert.equal(formatHistory(undefined), EMPTY_HISTORY_MESSAGE);
  assert.equal(EMPTY_HISTORY_MESSAGE, 'Sem cálculos registados nesta sessão.');
});

test('não emitir sequências de escape ANSI', () => {
  const output = formatHistory(makeEntries(25));

  assert.doesNotMatch(output, ANSI_PATTERN);
});

test('descrever entradas omitidas de forma singular e plural', () => {
  assert.equal(describeOmittedEntries(3, 3), null);
  assert.equal(
    describeOmittedEntries(2, 3),
    'A mostrar 2 de 3 entradas; 1 entrada anterior não apresentada.',
  );
  assert.equal(
    describeOmittedEntries(20, 25),
    'A mostrar 20 de 25 entradas; 5 entradas anteriores não apresentadas.',
  );
});
