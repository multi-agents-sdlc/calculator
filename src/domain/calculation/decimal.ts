/**
 * Valor decimal exato do domínio.
 *
 * O motor de cálculo não usa `number` (ponto flutuante binário) porque esse
 * tipo não representa todos os decimais exatos — `0,1 × 0,2` produziria
 * `0.020000000000000004`. O contrato representa o valor como um inteiro
 * (`coefficient`) elevado a uma escala decimal (`scale`), o que mantém o
 * resultado reprodutível e independente da plataforma.
 *
 * Exemplos:
 * - `5`      → `{ coefficient: 5n,  scale: 0 }`
 * - `-2`     → `{ coefficient: -2n, scale: 0 }`
 * - `3,75`   → `{ coefficient: 375n, scale: 2 }`
 * - `0,02`   → `{ coefficient: 2n,  scale: 2 }`
 *
 * Invariantes: `scale` é um inteiro maior ou igual a zero. Trailing zeros não
 * são removidos na construção (perdem-se apenas na apresentação), para que a
 * escala original do operando não se altere durante o parsing.
 */
export interface DecimalValue {
  readonly coefficient: bigint;
  readonly scale: number;
}

/**
 * Cria um `DecimalValue` validando as invariantes da representação.
 *
 * @throws {RangeError} quando `scale` não é um inteiro maior ou igual a zero.
 */
export function decimalFromParts(coefficient: bigint, scale: number): DecimalValue {
  if (!Number.isInteger(scale) || scale < 0) {
    throw new RangeError(`Escala decimal inválida: ${scale}. Deve ser um inteiro maior ou igual a zero.`);
  }
  return { coefficient, scale };
}

/**
 * Remove os zeros à direita da parte decimal sem alterar o valor.
 * `{ 250n, 2 }` (2,50) passa a `{ 25n, 1 }` (2,5).
 */
export function normalizeDecimal(value: DecimalValue): DecimalValue {
  let { coefficient, scale } = value;
  while (scale > 0 && coefficient % 10n === 0n) {
    coefficient /= 10n;
    scale -= 1;
  }
  return { coefficient, scale };
}

/** Indica se o valor é um inteiro exato (`10,0` é inteiro, `10,5` não é). */
export function isIntegerDecimal(value: DecimalValue): boolean {
  return normalizeDecimal(value).scale === 0;
}

/** Compara dois valores decimais por valor (não por representação). */
export function equalsDecimal(left: DecimalValue, right: DecimalValue): boolean {
  const a = normalizeDecimal(left);
  const b = normalizeDecimal(right);
  return a.coefficient === b.coefficient && a.scale === b.scale;
}

/**
 * Apresenta o valor para o utilizador em pt-PT: vírgula como separador
 * decimal, sem zeros à direita supérfluos e sem separador de milhares.
 *
 * Formatação manual (em vez de `Intl`) para ser determinística entre versões
 * de ICU e para nunca introduzir agrupamento de milhares no resultado.
 *
 * `{ 250n, 2 }` → `"2,5"` · `{ 100n, 1 }` → `"10"` · `{ 2n, 2 }` → `"0,02"`.
 */
export function formatDecimal(value: DecimalValue): string {
  const { coefficient, scale } = normalizeDecimal(value);
  const isNegative = coefficient < 0n;
  const digits = (isNegative ? -coefficient : coefficient).toString();
  const padded = digits.padStart(scale + 1, "0");
  const integerPart = scale === 0 ? padded : padded.slice(0, padded.length - scale);
  const fractionPart = scale === 0 ? "" : padded.slice(padded.length - scale);
  const sign = isNegative ? "-" : "";
  return fractionPart === "" ? `${sign}${integerPart}` : `${sign}${integerPart},${fractionPart}`;
}
