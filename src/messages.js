/**
 * Textos apresentados ao utilizador pela aplicação de consola.
 *
 * Centralizar as mensagens evita divergências entre a aplicação, os testes e a
 * documentação (README) e facilita a tradução/ajuste do tom das mensagens.
 */

/** Comando que termina a aplicação de forma limpa. */
export const EXIT_COMMAND = 'sair';

/** Operadores aceites pelo formato de entrada documentado. */
export const SUPPORTED_OPERATORS = ['+', '-', '*', '/'];

/** Formato de entrada aceite, tal como é mostrado ao utilizador. */
export const INPUT_FORMAT = '<número> <operador> <número>';

export const MESSAGES = {
  welcome: [
    'Calculadora de consola — operações básicas (+, -, *, /).',
    `Formato de entrada: ${INPUT_FORMAT}`,
    `Operadores suportados: ${SUPPORTED_OPERATORS.join(' ')}`,
    `Escreva "${EXIT_COMMAND}" ou Ctrl+D (EOF) para terminar.`,
    '',
  ].join('\n'),
  prompt: '> ',
  farewell: 'Aplicação terminada.\n',
  notImplemented: (expression) =>
    `Cálculo ainda não disponível nesta versão para "${expression}".`,
  unexpectedError:
    'Ocorreu um erro inesperado ao processar a entrada. Tente novamente.',
};
