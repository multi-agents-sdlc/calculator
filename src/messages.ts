/**
 * Catalogo de textos apresentados ao utilizador (pt-PT).
 *
 * Centralizar as mensagens garante que erros de entrada sao sempre
 * compreensiveis e nunca expoem detalhes internos nem stack traces.
 */

export const MENU_TITLE = 'Calculadora';

export const MENU_PROMPT = 'Escolha uma opção: ';
export const FIRST_OPERAND_PROMPT = 'Introduza o primeiro número: ';
export const SECOND_OPERAND_PROMPT = 'Introduza o segundo número: ';

export const INVALID_MENU_OPTION =
  'Opção inválida. Introduza um número entre 1 e 5.';

export const INVALID_OPERAND =
  'Valor inválido. Introduza um número, por exemplo 12, 3.5 ou -7.';

export const DIVISION_BY_ZERO =
  'Não é possível dividir por zero. Escolha outra operação.';

export const UNEXPECTED_ERROR =
  'Ocorreu um erro inesperado. A aplicação continua disponível.';

export const FAREWELL = 'A calculadora foi encerrada.';

export const INPUT_CLOSED = 'Entrada terminada. A calculadora foi encerrada.';

function formatNumber(value: number): string {
  return String(roundForDisplay(value));
}

function roundForDisplay(value: number): number {
  if (!Number.isFinite(value)) {
    return value;
  }
  return Number(value.toPrecision(12));
}

export interface ResultMessageParams {
  readonly label: string;
  readonly symbol: string;
  readonly left: number;
  readonly right: number;
  readonly value: number;
}

export function formatResultMessage(params: ResultMessageParams): string {
  const { label, symbol, left, right, value } = params;
  return `${label}: ${formatNumber(left)} ${symbol} ${formatNumber(right)} = ${formatNumber(value)}`;
}
