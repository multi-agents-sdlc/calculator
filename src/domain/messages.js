/**
 * Formato de entrada aceite pela calculadora, usado nas mensagens de erro
 * e na documentacao (README).
 */
export const EXPECTED_INPUT_FORMAT = '<número> <operador> <número>';

export const EXIT_COMMAND = 'sair';

const MESSAGES = Object.freeze({
  DIVISION_BY_ZERO:
    'Erro: a divisão por zero não é permitida. Nenhum resultado foi calculado; a calculadora continua disponível.',
  UNKNOWN_OPERATOR: `Erro: operador desconhecido. Usa um destes operadores: + - * /. Formato esperado: "${EXPECTED_INPUT_FORMAT}" (ex.: "2 + 3").`,
  INVALID_NUMBER: `Erro: os operandos têm de ser números, por exemplo 2, -5 ou 7.5. Formato esperado: "${EXPECTED_INPUT_FORMAT}" (ex.: "2 + 3").`,
  INVALID_FORMAT: `Erro: entrada inválida. Formato esperado: "${EXPECTED_INPUT_FORMAT}" (ex.: "2 + 3"). Escreve "${EXIT_COMMAND}" para terminar.`,
});

/**
 * Mapeia um codigo de erro de dominio na mensagem apresentada ao utilizador.
 * Devolve sempre uma mensagem nao vazia, mesmo para codigos desconhecidos,
 * para o ciclo de consola nunca ficar sem explicacao do que aconteceu.
 *
 * @param {string} code
 * @returns {string}
 */
export function messageForError(code) {
  const known = MESSAGES[code];

  if (typeof known === 'string') {
    return known;
  }

  return `Erro: falha inesperada (${String(code)}). Formato esperado: "${EXPECTED_INPUT_FORMAT}" (ex.: "2 + 3").`;
}
