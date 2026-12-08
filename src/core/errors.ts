/** Erros do núcleo de cálculo: contrato estável consumido pela interface e pelos testes. */

/** Identifica qual dos operandos provocou o erro de validação. */
export type OperandPosition = "left" | "right";

/** Rótulo legível de cada operando, usado nas mensagens de validação. */
export const OPERAND_LABEL: Record<OperandPosition, string> = {
  left: "primeiro operando",
  right: "segundo operando",
};

/** Códigos de erro estáveis do núcleo (não variam com tradução ou formatação). */
export type CalculationErrorCode = "INVALID_OPERAND" | "DIVISION_BY_ZERO" | "UNKNOWN_OPERATION";

export interface CalculationErrorDetails {
  /** Código estável para ramificação pela interface. */
  readonly code: CalculationErrorCode;
  /** Mensagem segura e legível, adequada a apresentar ao utilizador. */
  readonly message: string;
  /** Operando inválido, quando o erro é de validação de input. */
  readonly operand?: OperandPosition;
  /** Operação pedida, quando aplicável. */
  readonly operation?: string;
}

/**
 * Erro de domínio do núcleo de cálculo.
 *
 * É lançado pelas funções puras (`operate`, `parseOperand`) e convertido num
 * resultado `ok: false` por `calculate`, para que a interface não faça gestão
 * de exceções em fluxo normal.
 */
export class CalculationError extends Error {
  readonly code: CalculationErrorCode;
  readonly operand?: OperandPosition;
  readonly operation?: string;

  constructor(details: CalculationErrorDetails) {
    super(details.message);
    this.name = "CalculationError";
    this.code = details.code;
    this.operand = details.operand;
    this.operation = details.operation;
  }

  /** Representação serializável, pronta a devolver à interface. */
  toDetails(): CalculationErrorDetails {
    return {
      code: this.code,
      message: this.message,
      operand: this.operand,
      operation: this.operation,
    };
  }
}
