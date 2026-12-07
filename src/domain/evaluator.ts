/**
 * Avaliação de expressões aritméticas da calculadora.
 *
 * Suporta soma, subtração, multiplicação, divisão, parênteses e sinal unário.
 * Os erros de sintaxe ou de domínio são sempre sinalizados através de
 * {@link ExpressionError}, para que a camada de aplicação os possa apresentar
 * como mensagem ao utilizador sem terminar a sessão.
 */

export class ExpressionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExpressionError';
  }
}

type Operator = '+' | '-' | '*' | '/';

type Token =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'operator'; readonly value: Operator }
  | { readonly kind: 'leftParen' }
  | { readonly kind: 'rightParen' };

const NUMBER_PATTERN = /^(?:\d+(?:\.\d*)?|\.\d+)/;

function isDigit(character: string): boolean {
  return character >= '0' && character <= '9';
}

function isWhitespace(character: string): boolean {
  return character === ' ' || character === '\t' || character === '\n' || character === '\r';
}

/**
 * Avalia uma expressão aritmética e devolve o respetivo valor numérico.
 *
 * @throws {ExpressionError} quando a expressão está vazia, tem sintaxe inválida
 * ou produz uma operação indefinida (por exemplo, divisão por zero).
 */
export function evaluateExpression(expression: string): number {
  const tokens = tokenize(expression);

  if (tokens.length === 0) {
    throw new ExpressionError('Expressão vazia.');
  }

  const parser = new Parser(tokens);
  const value = parser.parseExpression();
  parser.assertFullyConsumed();

  if (!Number.isFinite(value)) {
    throw new ExpressionError('O resultado não é um número finito.');
  }

  return value;
}

function tokenize(expression: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;

  while (index < expression.length) {
    const character = expression[index];

    if (character === undefined) {
      break;
    }

    if (isWhitespace(character)) {
      index += 1;
      continue;
    }

    if (isDigit(character) || character === '.') {
      const match = NUMBER_PATTERN.exec(expression.slice(index));

      if (match === null) {
        throw new ExpressionError(`Número inválido na posição ${index + 1}.`);
      }

      const literal = match[0];
      tokens.push({ kind: 'number', value: Number.parseFloat(literal) });
      index += literal.length;
      continue;
    }

    if (character === '(') {
      tokens.push({ kind: 'leftParen' });
      index += 1;
      continue;
    }

    if (character === ')') {
      tokens.push({ kind: 'rightParen' });
      index += 1;
      continue;
    }

    if (character === '+' || character === '-' || character === '*' || character === '/') {
      tokens.push({ kind: 'operator', value: character });
      index += 1;
      continue;
    }

    throw new ExpressionError(`Carácter inválido "${character}" na posição ${index + 1}.`);
  }

  return tokens;
}

class Parser {
  private cursor = 0;

  private readonly tokens: readonly Token[];

  constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
  }

  parseExpression(): number {
    let value = this.parseTerm();

    for (;;) {
      const token = this.peek();

      if (token?.kind !== 'operator' || (token.value !== '+' && token.value !== '-')) {
        return value;
      }

      this.cursor += 1;
      const right = this.parseTerm();
      value = token.value === '+' ? value + right : value - right;
    }
  }

  assertFullyConsumed(): void {
    if (this.cursor < this.tokens.length) {
      throw new ExpressionError('Expressão inválida: sobram símbolos por interpretar.');
    }
  }

  private parseTerm(): number {
    let value = this.parseUnary();

    for (;;) {
      const token = this.peek();

      if (token?.kind !== 'operator' || (token.value !== '*' && token.value !== '/')) {
        return value;
      }

      this.cursor += 1;
      const right = this.parseUnary();

      if (token.value === '/') {
        if (right === 0) {
          throw new ExpressionError('Divisão por zero.');
        }

        value /= right;
        continue;
      }

      value *= right;
    }
  }

  private parseUnary(): number {
    const token = this.peek();

    if (token?.kind === 'operator' && (token.value === '-' || token.value === '+')) {
      this.cursor += 1;
      const value = this.parseUnary();
      return token.value === '-' ? -value : value;
    }

    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const token = this.peek();

    if (token === undefined) {
      throw new ExpressionError('Expressão incompleta.');
    }

    if (token.kind === 'number') {
      this.cursor += 1;
      return token.value;
    }

    if (token.kind === 'leftParen') {
      this.cursor += 1;
      const value = this.parseExpression();
      const closing = this.peek();

      if (closing?.kind !== 'rightParen') {
        throw new ExpressionError('Parêntese não fechado.');
      }

      this.cursor += 1;
      return value;
    }

    throw new ExpressionError('Expressão inválida.');
  }

  private peek(): Token | undefined {
    return this.tokens[this.cursor];
  }
}
