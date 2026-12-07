/** Texto de ajuda dos comandos disponíveis na sessão. */
export function helpLines(): readonly string[] {
  return [
    'Comandos disponíveis:',
    '  help                 mostra esta ajuda',
    '  history              lista os cálculos da sessão por ordem cronológica',
    '  history <posição>    mostra a expressão e o resultado do registo indicado',
    '  quit                 termina a sessão',
    'Qualquer outra entrada é avaliada como expressão aritmética (ex.: (2 + 3) * 4).',
  ];
}
