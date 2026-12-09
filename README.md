# calculator

Calculadora aritmética de consola, sem base de dados, rede ou autenticação.
Funciona apenas com entrada e saída padrão.

## Uso

```bash
python -m calculator
```

Menu apresentado:

```
=== Calculadora ===
1 - Adição
2 - Subtração
3 - Multiplicação
4 - Divisão
5 - Sair
```

Cada operação pede dois operandos, apresenta o resultado e regressa ao menu.
Os operandos aceitam inteiros e decimais (`2.5` ou `2,5`).

## Erros tratados

A aplicação nunca termina de forma abrupta por erros previsíveis:

| Situação | Comportamento |
| --- | --- |
| Divisão por zero | Mensagem `Não é possível dividir por zero: introduza um divisor diferente de zero.`; nenhum resultado é calculado e o menu volta a ser apresentado. |
| Operando não numérico (ex.: `abc`, vazio, `nan`, `inf`) | Mensagem `Erro: ...` com exemplo de valor válido e novo pedido do mesmo operando. |
| Opção de menu inválida (ex.: `9`) | Mensagem `Opção inválida... Escolha uma opção de 1 a 5.` e o menu é reapresentado. |
| Fim de entrada (`Ctrl+D` / pipe fechado) | Mensagem de encerramento e saída com código `0`. |

Todas as mensagens indicam como corrigir a entrada. Os erros de domínio vivem em
`calculator/errors.py` e são propagados com contexto, sem stack traces para o
utilizador.

## Estrutura

| Ficheiro | Responsabilidade |
| --- | --- |
| `calculator/errors.py` | Erros previsíveis com mensagens para o utilizador. |
| `calculator/operations.py` | Regras de cálculo puras (`add`, `subtract`, `multiply`, `divide`) e registo do menu. |
| `calculator/validation.py` | Conversão/validação de operandos e opções, formatação de resultados. |
| `calculator/menu.py` | Ciclo da consola, prompts, apresentação de erros e retorno ao menu. |
| `calculator/__main__.py` | Entrada `python -m calculator`. |

## Testes

Os testes usam apenas a biblioteca padrão (`unittest`) e injetam leitores e
escritores falsos, sem tocar em `stdin`/`stdout` reais:

```bash
python -m unittest discover -s tests -v
```
