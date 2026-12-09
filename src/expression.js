import { MESSAGES } from './messages.js';

/**
 * Ponto de extensão da avaliação de expressões.
 *
 * Nesta tarefa apenas existe a estrutura da aplicação: o parsing e as quatro
 * operações aritméticas são implementados numa tarefa seguinte, substituindo
 * (ou injetando) esta função. O contrato mantém-se estável — recebe a linha já
 * normalizada e devolve o texto a apresentar ao utilizador — para que o ciclo de
 * interação não tenha de ser alterado.
 *
 * @typedef {(expression: string) => string} ExpressionHandler
 */

/**
 * Implementação provisória: informa que o cálculo ainda não está disponível,
 * mantendo a aplicação ativa e o código de saída 0.
 *
 * @type {ExpressionHandler}
 */
export function notImplementedExpression(expression) {
  return MESSAGES.notImplemented(expression);
}
