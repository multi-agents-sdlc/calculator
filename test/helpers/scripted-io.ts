import type { PromptIO } from '../../src/cli.js';

/**
 * Implementacao de `PromptIO` guiada por um guiao fixo.
 *
 * `null` no guiao representa fim de entrada (EOF). Quando o guiao se esgota,
 * qualquer leitura devolve `null`, tal como aconteceria com o stdin fechado.
 */
export class ScriptedIO implements PromptIO {
  private readonly script: readonly (string | null)[];
  private cursor = 0;
  readonly transcript: string[] = [];

  constructor(script: readonly (string | null)[]) {
    this.script = script;
  }

  write(text: string): void {
    this.transcript.push(text);
  }

  async readLine(prompt: string): Promise<string | null> {
    this.transcript.push(prompt);

    if (this.cursor >= this.script.length) {
      return null;
    }

    const line = this.script[this.cursor] ?? null;
    this.cursor += 1;

    return line;
  }

  /** Tudo o que o utilizador "viu", incluindo prompts, numa unica string. */
  get output(): string {
    return this.transcript.join('\n');
  }
}
