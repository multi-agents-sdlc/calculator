import test from 'node:test';
import assert from 'node:assert/strict';

import { formatNumber, evaluate } from '../src/calculator.js';
import { CalculatorError } from '../src/errors.js';
import { OPERATIONS, buildOperationIndex, findOperation } from '../src/operations.js';

const operation = (name) => {
  const found = findOperation(name);
  assert.ok(found, `operação ${name} em falta`);
  return found;
};

test('as quatro operações base calculam corretamente', () => {
  assert.equal(evaluate(operation('soma'), [2, 3]), 5);
  assert.equal(evaluate(operation('subtracao'), [2, 3]), -1);
  assert.equal(evaluate(operation('multiplicacao'), [2, 3]), 6);
  assert.equal(evaluate(operation('divisao'), [10, 4]), 2.5);
});

test('cada operação do registo executa e devolve um número finito', () => {
  for (const entry of OPERATIONS) {
    const result = evaluate(entry, [8, 2]);
    assert.equal(typeof result, 'number', entry.name);
    assert.ok(Number.isFinite(result), entry.name);
  }
});

test('divisão por zero lança erro de domínio sem expor detalhes internos', () => {
  assert.throws(
    () => evaluate(operation('divisao'), [1, 0]),
    (error) => {
      assert.ok(error instanceof CalculatorError);
      assert.equal(error.code, 'DIVISION_BY_ZERO');
      assert.equal(error.message, 'Não é possível dividir por zero.');
      return true;
    },
  );
});

test('aridade e operandos inválidos são rejeitados', () => {
  assert.throws(() => evaluate(operation('soma'), [1]), CalculatorError);
  assert.throws(() => evaluate(operation('soma'), [1, Number.NaN]), CalculatorError);
  assert.throws(() => evaluate(operation('soma'), [1, Number.POSITIVE_INFINITY]), CalculatorError);
  assert.throws(() => evaluate(undefined, [1, 2]), CalculatorError);
});

test('formatNumber esconde ruído de vírgula flutuante', () => {
  assert.equal(formatNumber(0.1 + 0.2), '0.3');
  assert.equal(formatNumber(5), '5');
  assert.equal(formatNumber(2.5), '2.5');
  assert.equal(formatNumber(-1 / 3), '-0.333333333333');
  assert.throws(() => formatNumber(Number.NaN), CalculatorError);
});

test('o índice de operações não tem aliases ambíguos', () => {
  const index = buildOperationIndex();
  const aliases = OPERATIONS.flatMap((entry) => entry.aliases.map((alias) => alias.toLowerCase()));

  assert.equal(index.size, new Set(aliases).size);
  for (const alias of aliases) {
    assert.ok(index.has(alias), `alias ${alias} em falta no índice`);
  }
});
