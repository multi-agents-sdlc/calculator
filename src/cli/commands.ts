/**
 * Leitura de entrada do terminal.
 *
 * A entrada é primeiro interpretada como comando e só depois, se não
 * corresponder a nenhum comando conhecido, como expressão aritmética. Esta
 * ordem garante que o texto de um comando nunca é avaliado como cálculo.
 *
 * Os nomes dos comandos são comparados sem distinção de maiúsculas/minúsculas
 * (`history`, `HISTORY` e `History` são equivalentes), tal como o resto do
 * parsing de comandos da aplicação.
 */

export const HISTORY_COMMAND_NAME = 'history';
export const HELP_COMMAND_NAME = 'help';
export const QUIT_COMMAND_NAMES: readonly string[] = ['quit', 'exit'];

const POSITIVE_INTEGER_PATTERN = /^\d+$/;

export type Command =
  | { readonly type: 'empty' }
  | { readonly type: 'quit' }
  | { readonly type: 'help' }
  | { readonly type: 'history' }
  | { readonly type: 'historyEntry'; readonly position: number }
  | { readonly type: 'invalidHistoryEntry'; readonly argument: string }
  | { readonly type: 'calculation'; readonly expression: string };

/**
 * Classifica uma linha de entrada do utilizador.
 *
 * O comando é reconhecido pelo primeiro token, sem distinguir
 * maiúsculas/minúsculas. `history <posição>` aceita apenas inteiros positivos;
 * qualquer outro argumento é sinalizado como posição inválida.
 */
export function parseCommand(input: string): Command {
  const trimmed = input.trim();

  if (trimmed.length === 0) {
    return { type: 'empty' };
  }

  const [head, ...rest] = trimmed.split(/\s+/);
  const name = (head ?? '').toLowerCase();

  if (QUIT_COMMAND_NAMES.includes(name)) {
    return { type: 'quit' };
  }

  if (name === HELP_COMMAND_NAME) {
    return { type: 'help' };
  }

  if (name === HISTORY_COMMAND_NAME) {
    if (rest.length === 0) {
      return { type: 'history' };
    }

    if (rest.length === 1) {
      const argument = rest[0] ?? '';

      if (POSITIVE_INTEGER_PATTERN.test(argument)) {
        return { type: 'historyEntry', position: Number.parseInt(argument, 10) };
      }

      return { type: 'invalidHistoryEntry', argument };
    }

    return { type: 'invalidHistoryEntry', argument: rest.join(' ') };
  }

  return { type: 'calculation', expression: trimmed };
}
