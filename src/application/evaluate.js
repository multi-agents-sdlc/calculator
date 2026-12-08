/**
 * Operações aritméticas suportadas pela calculadora.
 *
 * Este módulo é a fronteira da aplicação: recebe um comando já reconhecido
 * (`{ name, args }`) e devolve um resultado numérico ou lança `CalculationError`.
 * A camada de sessão (`src/cli/session.js`) não conhece estas operações — recebe
 * o handler por injecção, pelo que o parsing/avaliação pode evoluir em separado.
 */

export class CalculationError extends Error {
  /**
   * @param {string} message
   */
  constructor(message) {
    super(message);
    this.name = 'CalculationError';
  }
}

/**
 * @typedef {object} Operation
 * @property {string} name
 * @property {string} summary
 * @property {(left: number, right: number) => number} compute
 */

/** @type {ReadonlyArray<Operation>} */
export const OPERATIONS = Object.freeze([
  { name: 'soma', summary: 'soma dois números', compute: (left, right) => left + right },
  { name: 'subtracao', summary: 'subtrai o segundo operando ao primeiro', compute: (left, right) => left - right },
  { name: 'multiplicacao', summary: 'multiplica dois números', compute: (left, right) => left * right },
  {
    name: 'divisao',
    summary: 'divide o primeiro operando pelo segundo',
    compute: (left, right) => {
      if (right === 0) {
        throw new CalculationError('Não é possível dividir por zero.');
      }
      return left / right;
    },
  },
]);

/** @type {ReadonlyArray<string>} */
export const SUPPORTED_OPERATIONS = Object.freeze(OPERATIONS.map((operation) => operation.name));

const OPERATIONS_BY_NAME = new Map(OPERATIONS.map((operation) => [operation.name, operation]));

/**
 * @param {string} raw
 * @returns {number}
 */
function toOperand(raw) {
  const text = String(raw ?? '').trim();
  if (text === '') {
    throw new CalculationError('Operando em falta. Indique dois números, por exemplo: soma 2 3');
  }

  const value = Number(text);
  if (!Number.isFinite(value)) {
    throw new CalculationError(`Operando inválido: "${text}". Use apenas números, por exemplo: soma 2 3`);
  }

  return value;
}

/**
 * Avalia um comando de cálculo já reconhecido pelo parser de sessão.
 *
 * @param {{ name: string, args?: ReadonlyArray<string> }} command
 * @returns {number}
 */
export function evaluate(command) {
  const operation = OPERATIONS_BY_NAME.get(String(command?.name ?? '').toLowerCase());
  if (!operation) {
    throw new CalculationError(
      `Operação desconhecida: "${command?.name ?? ''}". Escreva "ajuda" para ver as operações disponíveis.`,
    );
  }

  const args = Array.isArray(command?.args) ? command.args : [];
  if (args.length !== 2) {
    throw new CalculationError(
      `A operação "${operation.name}" espera 2 operandos (recebidos ${args.length}). Exemplo: ${operation.name} 2 3`,
    );
  }

  const [left, right] = args.map(toOperand);
  return operation.compute(left, right);
}
