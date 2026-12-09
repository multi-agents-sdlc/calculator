# calculator

Calculadora de consola em Python: adição, subtração, multiplicação e divisão
através de um menu interativo.

A aplicação usa apenas entrada e saída padrão (`stdin`/`stdout`). Não requer
base de dados, rede, autenticação nem dependências externas — só a biblioteca
padrão do Python.

## Estrutura

| Ficheiro | Responsabilidade |
| --- | --- |
| `calculator.py` | Motor de cálculo: funções puras (`add`, `subtract`, `multiply`, `divide`), validação de operandos (`parse_number`) e formatação de resultados. |
| `console_app.py` | Fluxo de consola: menu, leitura de operandos, tratamento de erros e saída. `stdin`/`stdout` são injetáveis. |
| `tests/test_calculator.py` | Testes unitários do motor de cálculo. |
| `tests/test_console_app.py` | Testes do fluxo de consola (menu, operações, erros, saída). |

## Executar a aplicação

```bash
python3 console_app.py
```

Menu:

```
=== Calculadora ===
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  0 - Sair
```

## Executar os testes

```bash
# biblioteca padrão (sem dependências)
python3 -m unittest discover -v -s tests -t .

# alternativa, se pytest estiver instalado
python3 -m pytest
```

Os testes são determinísticos: usam `io.StringIO` para simular a consola, não
fazem chamadas de rede e não escrevem em disco.

## Comportamento em erro

- Divisão por zero: apresenta `Erro: não é possível dividir por zero.` e volta
  ao menu sem calcular resultado inválido.
- Operando não numérico: apresenta `Entrada inválida: ... Tente novamente.` e
  solicita nova introdução do mesmo operando.
- Opção de menu inválida: apresenta `Opção inválida: ...` e volta a mostrar o
  menu.
- Fim de entrada (EOF): termina com código de saída `0`.
