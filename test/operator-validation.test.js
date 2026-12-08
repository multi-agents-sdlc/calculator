import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPPORTED_OPERATOR_SYMBOLS } from '../src/catalog.js';
import { ERROR_CODES, ValidationError } from '../src/errors.js';
import { parseOperand, validateCalculationInput, validateOperator } from '../src/validation.js';

const SUPPORTED_LIST = SUPPORTED_OPERATOR_SYMBOLS.join(', ');

/**
 * Garante que a mensagem é compreensível e não revela detalhes internos.
 * @param {string} message
 */
function assertFriendlyMessage(message) {
  assert.equal(typeof message, 'string');
  assert.ok(message.trim().length > 0, 'mensagem não deve ser vazia');
  assert.doesNotMatch(message, /stack/i, 'mensagem não deve conter stack trace');
  assert.doesNotMatch(
    message,
    /(TypeError|ReferenceError|SyntaxError|RangeError|ValidationError)/,
    'mensagem não deve conter nomes de exceções',
  );
  assert.doesNotMatch(message, /\bat\s+\S+\s*\(/, 'mensagem não deve conter frames de stack');
  assert.doesNotMatch(message, /undefined|null|NaN|\[object/, 'mensagem não deve expor tipos internos');
}

/**
 * @param {() => unknown} fn
 * @param {string} code
 */
function expectValidationError(fn, code) {
  try {
    fn();
  } catch (error) {
    assert.ok(error instanceof ValidationError, 'devia ser um erro de validação tratado');
    assert.equal(error.code, code);
    assertFriendlyMessage(error.message);
    return error;
  }
  assert.fail(`esperava erro ${code}`);
}

test('operador "%" é rejeitado com mensagem que identifica o operador e lista os suportados', () => {
  const error = expectValidationError(() => validateOperator('%'), ERROR_CODES.OPERATOR_INVALID);

  assert.match(error.message, /Operador "%"/);
  assert.ok(error.message.includes(SUPPORTED_LIST), 'devia listar os operadores do catálogo');
});

test('operadores inexistentes ou multi-caracteres são rejeitados', () => {
  for (const operator of ['abc', 'x', '++', '**', '//', '^', 'mod', '1']) {
    const error = expectValidationError(
      () => validateOperator(operator),
      ERROR_CODES.OPERATOR_INVALID,
    );
    assert.ok(
      error.message.includes(`"${operator}"`),
      `mensagem devia identificar o operador recebido: ${error.message}`,
    );
    assert.ok(error.message.includes(SUPPORTED_LIST));
  }
});

test('operador vazio (ou só espaços) pede operador obrigatório sem executar cálculo', () => {
  for (const operator of ['', '   ', null, undefined]) {
    const error = expectValidationError(
      () => validateOperator(operator),
      ERROR_CODES.OPERATOR_REQUIRED,
    );
    assert.match(error.message, /obrigatório/i);
    assert.ok(error.message.includes(SUPPORTED_LIST));
  }
});

test('operadores válidos do catálogo são aceites sem alterações', () => {
  for (const symbol of SUPPORTED_OPERATOR_SYMBOLS) {
    assert.equal(validateOperator(symbol), symbol);
  }
});

test('normalização limita-se a espaços em branco à volta', () => {
  assert.equal(validateOperator(' + '), '+');
  assert.equal(validateOperator('\t/\n'), '/');
  // Nenhum alias é criado: "x" não passa a "*".
  expectValidationError(() => validateOperator(' x '), ERROR_CODES.OPERATOR_INVALID);
});

test('operando não numérico produz mensagem amigável que pede valor numérico', () => {
  const error = expectValidationError(
    () => parseOperand('abc', 'primeiro valor'),
    ERROR_CODES.OPERAND_NOT_NUMERIC,
  );

  assert.match(error.message, /deve ser numérico/i);
  assert.match(error.message, /primeiro valor/);
});

test('formatos numéricos ambíguos não são aceites silenciosamente', () => {
  for (const value of ['0x10', '1,5', '1 2', '1e', '--3', '3.4.5']) {
    expectValidationError(() => parseOperand(value, 'valor'), ERROR_CODES.OPERAND_NOT_NUMERIC);
  }
});

test('operando vazio pede valor obrigatório', () => {
  for (const value of ['', '   ', null, undefined]) {
    const error = expectValidationError(
      () => parseOperand(value, 'segundo valor'),
      ERROR_CODES.OPERAND_REQUIRED,
    );
    assert.match(error.message, /obrigatório/i);
    assert.match(error.message, /segundo valor/);
  }
});

test('operandos numéricos válidos são convertidos', () => {
  assert.equal(parseOperand(' 42 '), 42);
  assert.equal(parseOperand('-3.5'), -3.5);
  assert.equal(parseOperand('.5'), 0.5);
  assert.equal(parseOperand('1e3'), 1000);
  assert.equal(parseOperand(7), 7);
});

test('validateCalculationInput devolve entrada canónica', () => {
  assert.deepEqual(validateCalculationInput({ left: ' 2 ', operator: ' + ', right: '3' }), {
    left: 2,
    operator: '+',
    right: 3,
  });
});

test('validateCalculationInput rejeita operador inválido antes do cálculo', () => {
  const error = expectValidationError(
    () => validateCalculationInput({ left: '5', operator: '%', right: '3' }),
    ERROR_CODES.OPERATOR_INVALID,
  );
  assert.ok(error.message.includes(SUPPORTED_LIST));
});
