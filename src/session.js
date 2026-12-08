/**
 * Sessão interativa da calculadora.
 *
 * A sessão não conhece readline, stdin/stdout nem TTY: recebe linhas e devolve
 * `{ saida, codigoSaida, terminar }`. Isso torna o fluxo testável com entrada
 * simulada, sem relógio e sem rede.
 */

import { History, LIMITE_APRESENTACAO } from './history.js';
import { avaliarExpressao, formatarResultado, ErroCalculadora } from './evaluator.js';

export const MENSAGEM_HISTORICO_VAZIO = 'Sem cálculos registados nesta sessão.';
export const MENSAGEM_ERRO_UTILIZACAO =
  "Erro de utilização: 'history' aceita no máximo um inteiro positivo. Uso: history [N]";
export const MENSAGEM_AJUDA = [
  'Comandos disponíveis:',
  '  <expressão>   calcula e regista no histórico (ex.: 2+3)',
  '  history       lista os cálculos da sessão (máx. 20 mais recentes)',
  '  history N     lista as N entradas mais recentes',
  '  help          mostra esta ajuda',
  '  sair          termina a sessão',
].join('\n');

/** Código de saída usado para erros de utilização de comandos. */
export const CODIGO_ERRO_UTILIZACAO = 2;
/** Código de saída usado para erros de avaliação de expressões. */
export const CODIGO_ERRO_EXPRESSAO = 1;

const RE_COMANDO_HISTORY = /^history(?:\s+(.*))?$/i;
const RE_INTEIRO_POSITIVO = /^[1-9]\d*$/;

/**
 * @param {{ indice: number, expressao: string, resultado: string }} entrada
 * @returns {string}
 */
export function formatarEntradaHistorico(entrada) {
  return `${entrada.indice}: ${entrada.expressao} = ${entrada.resultado}`;
}

/**
 * @typedef {object} ResultadoProcessamento
 * @property {string} saida Texto a apresentar (pode ser vazio).
 * @property {number} codigoSaida Código de saída do comando.
 * @property {boolean} terminar Indica que a sessão deve terminar.
 */

export class Session {
  /** @type {History} */
  #history;

  /**
   * @param {{ history?: History }} [opcoes] Histórico injetável (útil em testes).
   */
  constructor({ history = new History() } = {}) {
    // Uma sessão nova começa sempre vazia, mesmo que lhe seja entregue um
    // histórico reutilizado. Remover esta limpeza quebra o isolamento.
    history.limpar();
    this.#history = history;
  }

  /**
   * Histórico da sessão ativa (apenas leitura para consumidores externos).
   * @returns {History}
   */
  get history() {
    return this.#history;
  }

  /**
   * Processa uma linha submetida na sessão.
   *
   * @param {string} linha
   * @returns {ResultadoProcessamento}
   */
  processar(linha) {
    const texto = typeof linha === 'string' ? linha.trim() : '';
    if (texto === '') {
      return { saida: '', codigoSaida: 0, terminar: false };
    }

    const comando = texto.toLowerCase();

    if (comando === 'sair' || comando === 'exit' || comando === 'quit') {
      return { saida: '', codigoSaida: 0, terminar: true };
    }

    if (comando === 'help' || comando === 'ajuda' || comando === '?') {
      return { saida: MENSAGEM_AJUDA, codigoSaida: 0, terminar: false };
    }

    const comandoHistory = RE_COMANDO_HISTORY.exec(texto);
    if (comandoHistory) {
      return this.#processarHistory(comandoHistory[1]);
    }

    return this.#processarExpressao(texto);
  }

  /**
   * @param {string | undefined} argumento
   * @returns {ResultadoProcessamento}
   */
  #processarHistory(argumento) {
    if (argumento === undefined || argumento.trim() === '') {
      return this.#listar(LIMITE_APRESENTACAO, true);
    }

    const partes = argumento.trim().split(/\s+/);
    if (partes.length !== 1 || !RE_INTEIRO_POSITIVO.test(partes[0])) {
      return {
        saida: MENSAGEM_ERRO_UTILIZACAO,
        codigoSaida: CODIGO_ERRO_UTILIZACAO,
        terminar: false,
      };
    }

    const quantidade = Math.min(Number(partes[0]), LIMITE_APRESENTACAO);
    return this.#listar(quantidade, false);
  }

  /**
   * @param {number} limite
   * @param {boolean} indicarOmissao
   * @returns {ResultadoProcessamento}
   */
  #listar(limite, indicarOmissao) {
    const total = this.#history.total();
    if (total === 0) {
      return { saida: MENSAGEM_HISTORICO_VAZIO, codigoSaida: 0, terminar: false };
    }

    const entradas = this.#history.listarUltimos(limite);
    const omitidas = total - entradas.length;
    const linhas = [];

    if (indicarOmissao && omitidas > 0) {
      linhas.push(`(${omitidas} entradas anteriores não apresentadas.)`);
    }
    for (const entrada of entradas) {
      linhas.push(formatarEntradaHistorico(entrada));
    }

    return { saida: linhas.join('\n'), codigoSaida: 0, terminar: false };
  }

  /**
   * @param {string} expressao
   * @returns {ResultadoProcessamento}
   */
  #processarExpressao(expressao) {
    try {
      const valor = avaliarExpressao(expressao);
      const resultado = formatarResultado(valor);
      this.#history.adicionar(expressao, resultado);
      return { saida: resultado, codigoSaida: 0, terminar: false };
    } catch (erro) {
      if (erro instanceof ErroCalculadora) {
        return { saida: erro.mensagem, codigoSaida: CODIGO_ERRO_EXPRESSAO, terminar: false };
      }
      throw erro;
    }
  }
}

export default Session;
