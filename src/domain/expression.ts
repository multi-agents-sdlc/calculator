/**
 * Avaliação de expressões aritméticas da sessão de terminal.
 *
 * Implementação própria (recursive descent) em vez de `eval`/`Function`:
 * o input vem do utilizador e nunca deve ser executado como código.
 */

export class ExpressionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExpressionError';
  }
}

const MAX_RESULT_ABS = 1e21;

/**
 * Devolve o valor numérico da expressão ou lança `ExpressionError`
 * com uma mensagem em português pronta a apresentar ao utilizador.
 */
export function evaluateExpression(rawInput: string): number {
  const input = rawInput.trim();
  if (input === '') {
    throw new ExpressionError('expressão vazia');
  }

  const parser = new ExpressionParser(input);
  const value = parser.parseExpression();
  parser.expectEnd();

  if (!Number.isFinite(value)) {
    throw new ExpressionError('resultado não finito');
  }

  return value;
}

/**
 * Formata o resultado tal como é apresentado ao utilizador. Mantém o valor
 * legível (evita ruído de vírgula flutuante como `0.30000000000000004`).
 */
export function formatNumber(value: number): string {
  if (Object.is(value, -0)) {
    return '0';
  }
  if (Number.isInteger(value) && Math.abs(value) < MAX_RESULT_ABS) {
    return value.toString();
  }
  const rounded = Number.parseFloat(value.toPrecision(12));
  return String(rounded);
}

class ExpressionParser {
  private readonly input: string;
  private index = 0;

  constructor(input: string) {
    this.input = input;
  }

  parseExpression(): number {
    let value = this.parseTerm();
    for (;;) {
      this.skipSpaces();
      const operator = this.current();
      if (operator !== '+' && operator !== '-') {
        return value;
      }
      this.index += 1;
      const right = this.parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
  }

  expectEnd(): void {
    this.skipSpaces();
    if (this.index < this.input.length) {
      throw new ExpressionError(`caractere inesperado "${this.current()}"`);
    }
  }

  private parseTerm(): number {
    let value = this.parseUnary();
    for (;;) {
      this.skipSpaces();
      const operator = this.current();
      if (operator !== '*' && operator !== '/' && operator !== '%') {
        return value;
      }
      this.index += 1;
      const right = this.parseUnary();
      if ((operator === '/' || operator === '%') && right === 0) {
        throw new ExpressionError('divisão por zero');
      }
      value = operator === '*' ? value * right : operator === '/' ? value / right : value % right;
    }
  }

  private parseUnary(): number {
    this.skipSpaces();
    const sign = this.current();
    if (sign === '-') {
      this.index += 1;
      return -this.parseUnary();
    }
    if (sign === '+') {
      this.index += 1;
      return this.parseUnary();
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePrimary();
    this.skipSpaces();
    if (this.current() !== '^') {
      return base;
    }
    this.index += 1;
    // Associatividade à direita: 2^3^2 = 2^(3^2).
    return base ** this.parseUnary();
  }

  private parsePrimary(): number {
    this.skipSpaces();
    if (this.current() === '(') {
      this.index += 1;
      const value = this.parseExpression();
      this.skipSpaces();
      if (this.current() !== ')') {
        throw new ExpressionError('parêntese não fechado');
      }
      this.index += 1;
      return value;
    }
    return this.parseNumber();
  }

  private parseNumber(): number {
    this.skipSpaces();
    const start = this.index;
    while (isDigit(this.current())) {
      this.index += 1;
    }
    if (this.current() === '.') {
      this.index += 1;
      while (isDigit(this.current())) {
        this.index += 1;
      }
    }
    if (this.index === start) {
      throw new ExpressionError(
        this.current() === undefined
          ? 'expressão incompleta'
          : `caractere inesperado "${this.current()}"`,
      );
    }
    const text = this.input.slice(start, this.index);
    const value = Number.parseFloat(text);
    if (Number.isNaN(value)) {
      throw new ExpressionError(`número inválido "${text}"`);
    }
    return value;
  }

  private skipSpaces(): void {
    while (this.index < this.input.length && isSpace(this.input[this.index])) {
      this.index += 1;
    }
  }

  private current(): string | undefined {
    return this.input[this.index];
  }
}

function isDigit(char: string | undefined): boolean {
  return char !== undefined && char >= '0' && char <= '9';
}

function isSpace(char: string | undefined): boolean {
  return char !== undefined && /\s/.test(char);
}
