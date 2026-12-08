/**
 * Operadores suportados pelo motor de cálculo.
 *
 * O identificador interno é estável e independente do glifo apresentado na
 * interface; a normalização de símbolos (`×`, `*`, `÷`, `/`, `−`, `-`) fica
 * concentrada aqui para que as operações recebam sempre um `Operator`.
 */
export const OPERATORS = ["add", "subtract", "multiply", "divide"] as const;

export type Operator = (typeof OPERATORS)[number];

/** Símbolo canónico de cada operador, usado em mensagens e na interface. */
export const OPERATOR_SYMBOLS: Readonly<Record<Operator, string>> = {
  add: "+",
  subtract: "−",
  multiply: "×",
  divide: "÷",
};

/**
 * Símbolos aceites na entrada, incluindo o identificador interno (útil para
 * chamadas máquina-a-máquina) e as variantes ASCII do teclado.
 */
const OPERATOR_ALIASES: Readonly<Record<string, Operator>> = {
  "+": "add",
  add: "add",
  "-": "subtract",
  "\u2212": "subtract", // sinal de menos tipográfico
  subtract: "subtract",
  "*": "multiply",
  "\u00d7": "multiply", // ×
  multiply: "multiply",
  "/": "divide",
  "\u00f7": "divide", // ÷
  divide: "divide",
};

/**
 * Normaliza o operador recebido para o identificador interno.
 *
 * @returns o `Operator` correspondente ou `null` quando o operador não está
 * no conjunto suportado (`%`, `^`, texto vazio, `null`, `undefined`, ...).
 */
export function normalizeOperator(raw: unknown): Operator | null {
  if (typeof raw !== "string") return null;
  const key = raw.trim();
  if (key === "") return null;
  return OPERATOR_ALIASES[key] ?? null;
}

/** Texto do operador aceite (lista usada em mensagens de erro). */
export const SUPPORTED_OPERATOR_SYMBOLS = OPERATORS.map((operator) => OPERATOR_SYMBOLS[operator]).join(", ");
