/**
 * Contrato de uma operação binária do núcleo de cálculo.
 *
 * Cada operação recebe operandos já validados e normalizados e devolve o
 * resultado normalizado (ou lança um erro tipado de domínio).
 */

export interface BinaryOperation {
  /** Símbolo apresentado na interface. */
  readonly symbol: BinaryOperatorSymbol;
  /** Nome acessível da operação (rótulo para leitores de ecrã). */
  readonly label: string;
  /** Aplica a operação a dois operandos normalizados. */
  apply(left: number, right: number): number;
}

export type BinaryOperatorSymbol = '+' | '-' | '×' | '÷';
