/**
 * Catálogo único de mensagens de erro apresentadas à pessoa utilizadora.
 *
 * Regras do catálogo (fonte de verdade para a UI e para os testes):
 * - Texto em português, compreensível por um utilizador final.
 * - Sem detalhes internos: nada de stack traces, nomes de exceções,
 *   tipos de dados, identificadores técnicos ou valores como `undefined`/`NaN`.
 * - Cada mensagem termina com pontuação e diz o que fazer a seguir.
 */

/** Operadores suportados pela calculadora. */
export const SUPPORTED_OPERATORS = Object.freeze(['+', '-', '*', '/']);

const SUPPORTED_OPERATORS_TEXT = SUPPORTED_OPERATORS.join(', ');

/** Códigos estáveis de erro. */
export const ERROR_CODES = Object.freeze({
  OPERANDO_VAZIO: 'OPERANDO_VAZIO',
  VALOR_NAO_NUMERICO: 'VALOR_NAO_NUMERICO',
  OPERADOR_VAZIO: 'OPERADOR_VAZIO',
  OPERADOR_INVALIDO: 'OPERADOR_INVALIDO',
  DIVISAO_POR_ZERO: 'DIVISAO_POR_ZERO',
  RESULTADO_INVALIDO: 'RESULTADO_INVALIDO',
});

/** Mensagens amigáveis, mapeadas por código de erro. */
export const ERROR_CATALOG = Object.freeze({
  [ERROR_CODES.OPERANDO_VAZIO]:
    'Preencha os dois operandos antes de calcular.',
  [ERROR_CODES.VALOR_NAO_NUMERICO]:
    'O valor introduzido deve ser numérico. Introduza um número, por exemplo 12, -3.5 ou 0.75.',
  [ERROR_CODES.OPERADOR_VAZIO]:
    `Escolha um operador. Os operadores suportados são: ${SUPPORTED_OPERATORS_TEXT}.`,
  [ERROR_CODES.OPERADOR_INVALIDO]:
    `O operador indicado não é suportado. Utilize um destes operadores: ${SUPPORTED_OPERATORS_TEXT}.`,
  [ERROR_CODES.DIVISAO_POR_ZERO]:
    'Não é possível dividir por zero. Introduza um divisor diferente de 0.',
  [ERROR_CODES.RESULTADO_INVALIDO]:
    'O resultado não pode ser calculado com estes valores. Introduza números mais pequenos.',
});

/**
 * Devolve a mensagem amigável associada a um código de erro.
 *
 * @param {string} code Código estável do catálogo.
 * @returns {string}
 */
export function messageFor(code) {
  return ERROR_CATALOG[code];
}
