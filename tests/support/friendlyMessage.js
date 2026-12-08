/**
 * Apoio aos testes: helpers partilhados para validar as mensagens amigáveis
 * entregues à pessoa utilizadora. Não é um ficheiro de testes (o runner
 * `node --test` só recolhe `*.test.js`).
 */

import assert from 'node:assert/strict';

/**
 * Fragmentos que nunca devem aparecer numa mensagem para o utilizador final:
 * stack traces, nomes de exceções, tipos internos ou valores técnicos.
 */
export const FORBIDDEN_FRAGMENTS = Object.freeze([
  'error',
  'erro:',
  'exception',
  'stack',
  'trace',
  'typeerror',
  'rangeerror',
  'syntaxerror',
  'referenceerror',
  'undefined',
  'null',
  'nan',
  'infinity',
  ' at ',
  'function',
  'object',
  'string',
  'boolean',
  '.js',
  '.ts',
  '###',
]);

/**
 * Valida que uma mensagem é apresentável a um utilizador final.
 *
 * @param {unknown} message
 * @param {{ label?: string }} [options]
 */
export function assertFriendlyMessage(message, { label = 'mensagem' } = {}) {
  assert.equal(typeof message, 'string', `${label} deve ser texto`);
  assert.ok(message.length > 0, `${label} não pode estar vazia`);

  const normalized = message.trim();
  assert.ok(normalized.length > 0, `${label} não pode ser só espaços`);
  assert.equal(message, normalized, `${label} não deve ter espaços nas pontas`);

  assert.doesNotMatch(message, /[\r\n\t]/, `${label} não deve ter quebras de linha nem tabs`);
  assert.doesNotMatch(message, /\s{2,}/, `${label} não deve ter indentação de stack trace`);
  assert.match(message, /[.!?]$/, `${label} deve terminar com pontuação`);

  const lower = normalized.toLowerCase();
  for (const fragment of FORBIDDEN_FRAGMENTS) {
    assert.ok(
      !lower.includes(fragment),
      `${label} não deve conter detalhes internos (encontrado: ${JSON.stringify(fragment)})`,
    );
  }
}

/**
 * Executa uma função e falha o teste se ela lançar uma exceção.
 * Usado como guarda de regressão: entradas inválidas nunca devem lançar.
 *
 * @template T
 * @param {() => T} fn
 * @param {string} description
 * @returns {T}
 */
export function withoutThrowing(fn, description) {
  let result;
  assert.doesNotThrow(() => {
    result = fn();
  }, `${description} não deve lançar exceções`);
  return /** @type {T} */ (result);
}
