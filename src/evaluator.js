/**
 * Avaliação de expressões aritméticas simples, sem `eval`.
 *
 * Suporta `+ - * /`, parênteses, números decimais e sinal unário.
 * Erros são sempre `ErroCalculadora` com mensagem estável e pronta a mostrar.
 */

export const MSG_SINTAXE = 'Erro de sintaxe: expressão inválida.';
export const MSG_DIVISAO_ZERO = 'Erro: divisão por zero.';

export class ErroCalculadora extends Error {
  /**
   * @param {string} mensagem Mensagem estável apresentada ao utilizador.
   * @param {{ codigoSaida?: number }} [opcoes]
   */
  constructor(mensagem, { codigoSaida = 1 } = {}) {
    super(mensagem);
    this.name = 'ErroCalculadora';
    this.mensagem = mensagem;
    this.codigoSaida = codigoSaida;
  }
}

const OPERADORES = '+-*/()';

/**
 * @param {string} texto
 * @returns {{ tipo: 'numero' | 'sinal', valor: number | string }[]}
 */
function tokenizar(texto) {
  /** @type {{ tipo: 'numero' | 'sinal', valor: number | string }[]} */
  const tokens = [];
  let i = 0;

  while (i < texto.length) {
    const caractere = texto[i];

    if (caractere === ' ' || caractere === '\t') {
      i += 1;
      continue;
    }

    if (/[0-9]/.test(caractere) || (caractere === '.' && /[0-9]/.test(texto[i + 1] ?? ''))) {
      let j = i;
      let pontos = 0;
      while (j < texto.length && /[0-9.]/.test(texto[j])) {
        if (texto[j] === '.') pontos += 1;
        j += 1;
      }
      if (pontos > 1) throw new ErroCalculadora(MSG_SINTAXE);
      const numero = Number(texto.slice(i, j));
      if (!Number.isFinite(numero)) throw new ErroCalculadora(MSG_SINTAXE);
      tokens.push({ tipo: 'numero', valor: numero });
      i = j;
      continue;
    }

    if (OPERADORES.includes(caractere)) {
      tokens.push({ tipo: 'sinal', valor: caractere });
      i += 1;
      continue;
    }

    throw new ErroCalculadora(MSG_SINTAXE);
  }

  return tokens;
}

/**
 * Avalia a expressão e devolve o valor numérico.
 *
 * @param {string} expressao
 * @returns {number}
 * @throws {ErroCalculadora} Sintaxe inválida ou divisão por zero.
 */
export function avaliarExpressao(expressao) {
  if (typeof expressao !== 'string' || expressao.trim() === '') {
    throw new ErroCalculadora(MSG_SINTAXE);
  }

  const tokens = tokenizar(expressao);
  let posicao = 0;

  /** @returns {{ tipo: 'numero' | 'sinal', valor: number | string } | undefined} */
  const espiar = () => tokens[posicao];
  /** @returns {{ tipo: 'numero' | 'sinal', valor: number | string }} */
  const consumir = () => tokens[posicao++];
  /** @returns {boolean} */
  const noFim = () => posicao >= tokens.length;

  /** @returns {number} */
  function parseExpressao() {
    let valor = parseTermo();
    while (!noFim() && (espiar()?.valor === '+' || espiar()?.valor === '-')) {
      const operador = consumir().valor;
      const direito = parseTermo();
      valor = operador === '+' ? valor + direito : valor - direito;
    }
    return valor;
  }

  /** @returns {number} */
  function parseTermo() {
    let valor = parseFator();
    while (!noFim() && (espiar()?.valor === '*' || espiar()?.valor === '/')) {
      const operador = consumir().valor;
      const direito = parseFator();
      if (operador === '*') {
        valor = valor * direito;
      } else {
        if (direito === 0) throw new ErroCalculadora(MSG_DIVISAO_ZERO);
        valor = valor / direito;
      }
    }
    return valor;
  }

  /** @returns {number} */
  function parseFator() {
    const token = espiar();
    if (!token) throw new ErroCalculadora(MSG_SINTAXE);

    if (token.tipo === 'numero') {
      consumir();
      return /** @type {number} */ (token.valor);
    }

    if (token.valor === '+') {
      consumir();
      return parseFator();
    }

    if (token.valor === '-') {
      consumir();
      return -parseFator();
    }

    if (token.valor === '(') {
      consumir();
      const valor = parseExpressao();
      if (noFim() || espiar()?.valor !== ')') throw new ErroCalculadora(MSG_SINTAXE);
      consumir();
      return valor;
    }

    throw new ErroCalculadora(MSG_SINTAXE);
  }

  const resultado = parseExpressao();
  if (!noFim()) throw new ErroCalculadora(MSG_SINTAXE);
  return resultado;
}

/**
 * Formata o valor numérico de forma estável e determinística.
 *
 * A mesma função é usada na resposta imediata e na listagem do histórico,
 * o que garante consistência entre os dois caminhos.
 *
 * @param {number} valor
 * @returns {string}
 */
export function formatarResultado(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    throw new ErroCalculadora(MSG_SINTAXE);
  }
  const arredondado = Number(valor.toPrecision(12));
  if (arredondado === 0) return '0';
  return String(arredondado);
}
