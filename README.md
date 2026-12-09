# calculator

Calculadora aritmética de consola, em Python, sem base de dados, rede ou
autenticação: funciona apenas com a entrada e a saída padrão.

## Utilização

```bash
python -m calculator
# ou
python main.py
```

O menu apresenta as operações disponíveis e a opção de saída:

```
===== Calculadora =====
  1) Adição (+)
  2) Subtração (-)
  3) Multiplicação (×)
  4) Divisão (÷)
  5) Sair
Escolha uma opção:
```

Cada operação pede dois operandos, apresenta o resultado no formato
`2 + 3 = 5` e regressa ao menu. O ciclo repete-se até o utilizador escolher
a opção `5`. Terminar a entrada (`Ctrl+D`) também encerra a aplicação sem
erro.

## Comportamento em erro

| Situação | Comportamento |
| --- | --- |
| Opção de menu inexistente | Mensagem `Opção inválida` e menu reapresentado |
| Operando não numérico | Mensagem de erro e novo pedido do mesmo operando |
| Divisão por zero | Mensagem de erro clara, sem resultado inválido, e volta ao menu |

Aceita inteiros, decimais, números negativos e vírgula como separador
decimal (`1,5`). Valores não finitos (`nan`, `inf`) são rejeitados.

## Estrutura

| Módulo | Responsabilidade |
| --- | --- |
| `calculator/engine.py` | Operações aritméticas puras; `DivisionByZeroError` |
| `calculator/validation.py` | Conversão de texto em número (`parse_operand`) |
| `calculator/console.py` | Menu, ciclo de execução e apresentação de resultados |
| `calculator/__main__.py` | Ponto de entrada `python -m calculator` |
| `main.py` | Ponto de entrada `python main.py` |

`CalculatorConsole` recebe `read_line`/`write_line` opcionais, o que permite
testar o ciclo completo sem tocar em `sys.stdin`/`sys.stdout`.

## Testes

```bash
python -m pytest
```
