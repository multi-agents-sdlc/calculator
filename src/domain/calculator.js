import { CalculationError } from './errors.js';

/**
 * Núcleo aritmético da calculadora.
 *
 * Nota: a engine completa (operações suportadas, precisão, etc.) pertence à
 * subtask #101. Aqui fica a implementação mínima necessária para que a sessão
 * de terminal possa ser executada e testada ponta-a-ponta; o loop de sessão
 * depende apenas do contrato `compute(operator, left, right)`.
 *
 * @typedef {Object} Calculator
 * @property {(operator: string, left: number, right: number) => number} compute
 */

/** @returns {Calculator} */
export function createCalculator() {
  return {
    compute(operator, left, right) {
      switch (operator) {
        case '+':
          return left + right;
        case '-':
          return left - right;
        case '*':
        case 'x':
        case 'X':
        case '×':
          return left * right;
        case '/':
        case '÷':
          if (right === 0) {
            throw new CalculationError('Divisão por zero não é permitida.', 'DIVISION_BY_ZERO');
          }
          return left / right;
        default:
          throw new CalculationError(`Operador não suportado: ${operator}`, 'UNSUPPORTED_OPERATOR');
      }
    },
  };
}
