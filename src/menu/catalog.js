/**
 * Catálogo das operações e dos comandos do menu.
 *
 * Fonte única de verdade partilhada pelo menu, pelo parsing da escolha do
 * utilizador e pela ajuda: se uma operação nova for adicionada aqui, o parsing
 * e as mensagens de erro passam a aceitá-la sem alterações.
 */

/**
 * @typedef {object} Operation
 * @property {number} id Identificador numérico usado no menu.
 * @property {string} key Nome estável da operação (usado pelo domínio).
 * @property {string} symbol Símbolo apresentado ao utilizador.
 * @property {string} label Designação legível da operação.
 * @property {number} arity Número de operandos necessários.
 */

/** Comando textual de ajuda. */
export const HELP_COMMAND = 'ajuda';

/** Comando textual de saída. */
export const EXIT_COMMAND = 'sair';

/**
 * Formas aceites do comando de ajuda (já normalizadas: minúsculas, sem acentos).
 * @type {ReadonlyArray<string>}
 */
export const HELP_ALIASES = Object.freeze([HELP_COMMAND, 'help', 'h', '?']);

/**
 * Formas aceites do comando de saída (já normalizadas: minúsculas, sem acentos).
 * @type {ReadonlyArray<string>}
 */
export const EXIT_ALIASES = Object.freeze([EXIT_COMMAND, 'exit', 'quit', 'q']);

/**
 * Operações disponíveis no menu, pela ordem em que são apresentadas.
 * @type {ReadonlyArray<Operation>}
 */
export const OPERATIONS = Object.freeze([
  Object.freeze({ id: 1, key: 'add', symbol: '+', label: 'Soma', arity: 2 }),
  Object.freeze({ id: 2, key: 'subtract', symbol: '-', label: 'Subtração', arity: 2 }),
  Object.freeze({ id: 3, key: 'multiply', symbol: 'x', label: 'Multiplicação', arity: 2 }),
  Object.freeze({ id: 4, key: 'divide', symbol: '/', label: 'Divisão', arity: 2 }),
]);

/**
 * Devolve a operação com o identificador indicado, ou `null` se não existir.
 *
 * @param {number} id
 * @param {ReadonlyArray<Operation>} [operations]
 * @returns {Operation | null}
 */
export function operationById(id, operations = OPERATIONS) {
  if (!Number.isInteger(id)) return null;
  return operations.find((operation) => operation.id === id) ?? null;
}

/**
 * Identificadores válidos das operações, por ordem.
 *
 * @param {ReadonlyArray<Operation>} [operations]
 * @returns {number[]}
 */
export function operationIds(operations = OPERATIONS) {
  return operations.map((operation) => operation.id);
}

/**
 * Descreve o intervalo de opções aceites, por exemplo `1-4` (contíguo) ou
 * `1, 3, 5` (com falhas), para usar em mensagens de erro e de ajuda.
 *
 * @param {ReadonlyArray<Operation>} [operations]
 * @returns {string}
 */
export function formatOperationRange(operations = OPERATIONS) {
  const ids = operationIds(operations).sort((a, b) => a - b);
  if (ids.length === 0) return '';
  if (ids.length === 1) return String(ids[0]);
  const isConsecutive = ids.every((id, index) => index === 0 || id === ids[index - 1] + 1);
  return isConsecutive ? `${ids[0]}-${ids[ids.length - 1]}` : ids.join(', ');
}

/**
 * Texto de ajuda com as operações e os comandos disponíveis, incluindo a forma
 * de sair. O ciclo principal decide quando o apresentar (é a resposta ao
 * comando de ajuda).
 *
 * @param {ReadonlyArray<Operation>} [operations]
 * @returns {string}
 */
export function formatHelp(operations = OPERATIONS) {
  const operationsBlock = operations
    .map((operation) => `  ${operation.id}) ${operation.label} (${operation.symbol})`)
    .join('\n');

  return [
    'Operações disponíveis:',
    operationsBlock,
    '',
    'Comandos:',
    `  ${HELP_ALIASES.join(', ')} - mostra esta ajuda`,
    `  ${EXIT_ALIASES.join(', ')} - encerra a aplicação`,
  ].join('\n');
}
