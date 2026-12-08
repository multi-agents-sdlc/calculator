/**
 * Catálogo central de mensagens e códigos de erro da calculadora.
 *
 * Regras do catálogo:
 * - As mensagens são escritas para o utilizador final (português, tom neutro).
 * - Nunca incluem stack trace, nome de exceção ou tipo de dados interno.
 * - Cada entrada é identificada por um código estável, para que a interface
 *   possa mapear o erro sem depender do texto.
 */

/** Códigos de erro estáveis (contrato observável pela interface). */
export const ERROR_CODES = Object.freeze({
  INVALID_OPERAND: 'INVALID_OPERAND',
  INVALID_OPERATOR: 'INVALID_OPERATOR',
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  RESULT_NOT_REPRESENTABLE: 'RESULT_NOT_REPRESENTABLE',
});

/** Operadores suportados pela aplicação, por ordem de apresentação. */
export const SUPPORTED_OPERATORS = Object.freeze(['+', '-', '*', '/']);

/** Campos de formulário associados a cada mensagem de erro. */
export const FIELDS = Object.freeze({
  FIRST_OPERAND: 'firstOperand',
  SECOND_OPERAND: 'secondOperand',
  OPERATOR: 'operator',
});

/** Ordinais usados para identificar qual dos operandos está inválido. */
const OPERAND_ORDINALS = Object.freeze({
  first: 'primeiro',
  second: 'segundo',
});

/**
 * Normaliza o valor do operador para poder ser mostrado na mensagem sem
 * expor conteúdo inesperado (controlo de tamanho e de caracteres).
 *
 * @param {unknown} rawOperator
 * @returns {string} operador sanitizado, ou string vazia se não houver nada a mostrar
 */
function describeOperator(rawOperator) {
  if (typeof rawOperator !== 'string') {
    return '';
  }

  const printable = rawOperator
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 20);

  return printable;
}

/** Mensagens amigáveis, indexadas por código de erro. */
export const MESSAGES = Object.freeze({
  /**
   * Mensagem única para operando vazio, só com espaços ou com texto não
   * numérico. Identifica o operando (primeiro/segundo) e o esperado.
   *
   * @param {'first' | 'second'} position
   * @returns {string}
   */
  invalidOperand(position) {
    const ordinal = OPERAND_ORDINALS[position] ?? OPERAND_ORDINALS.first;
    return (
      `O ${ordinal} operando deve ser um valor numérico. ` +
      'Introduza um número inteiro ou decimal, incluindo valores negativos (ex.: 12 ou -3.5).'
    );
  },

  /**
   * @param {unknown} rawOperator operador introduzido pelo utilizador
   * @returns {string}
   */
  invalidOperator(rawOperator) {
    const supported = SUPPORTED_OPERATORS.join(' ');
    const shown = describeOperator(rawOperator);

    if (shown === '') {
      return `Indique um operador para calcular. Operadores suportados: ${supported}.`;
    }

    return `O operador "${shown}" não é válido. Operadores suportados: ${supported}.`;
  },

  /** @returns {string} */
  divisionByZero() {
    return 'Não é possível dividir por zero. Introduza um segundo operando diferente de 0.';
  },

  /** @returns {string} */
  resultNotRepresentable() {
    return (
      'O resultado é demasiado grande para ser apresentado. ' +
      'Verifique os valores introduzidos e tente novamente.'
    );
  },
});
