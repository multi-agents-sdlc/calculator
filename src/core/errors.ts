/**
 * Catálogo de erros do núcleo de cálculo.
 *
 * Os códigos são estáveis e independentes do transporte (interface, CLI, API)
 * e as mensagens ficam centralizadas para que apresentação e testes usem
 * exactamente o mesmo texto.
 */
export type CalculationErrorCode = 'INVALID_OPERAND' | 'UNSUPPORTED_OPERATION';

/** Campo do formulário a que um erro de operando deve ser associado. */
export type OperandField = 'firstOperand' | 'secondOperand';

export const CALCULATION_ERROR_MESSAGES: Readonly<Record<CalculationErrorCode, string>> = {
  INVALID_OPERAND: 'Operando inválido.',
  UNSUPPORTED_OPERATION: 'Operação não suportada.',
};

export interface CalculationError {
  readonly code: CalculationErrorCode;
  /** Mensagem pronta a apresentar ao utilizador (identifica o operando). */
  readonly message: string;
  /** Campo a destacar na interface, quando o erro é de um operando. */
  readonly field?: OperandField;
}
