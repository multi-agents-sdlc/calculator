'use strict';

/**
 * Texto de ajuda da CLI (comandos `help` e `--help`).
 *
 * É a fonte única da ajuda integrada: o README documenta exatamente os mesmos
 * comandos e o teste em `test/help.test.js` falha se as duas documentações
 * divergirem.
 */
const HELP_TEXT = `Calculadora de terminal.

Utilização:
  <expressão>     Avalia a expressão e mostra o resultado (ex.: 2+3 → 5).
  help            Mostra esta ajuda.
  history [N]     Lista os cálculos bem-sucedidos da sessão ativa, por ordem
                  cronológica crescente e numerados a partir de 1.
                  Sem N são apresentadas as 20 entradas mais recentes (limite
                  por omissão de 20); N é um inteiro positivo e limita a
                  listagem às N entradas mais recentes, preservando sempre a
                  numeração original de cada entrada.
  exit            Termina a sessão.

O histórico é apenas em memória (não é persistido entre sessões) e regista
apenas os cálculos avaliados com sucesso: expressões inválidas, divisões por
zero e comandos de consulta (help, history) não são registados.
`;

module.exports = { HELP_TEXT };
