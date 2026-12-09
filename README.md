# calculator

Calculadora de consola em Python: soma, subtração, multiplicação e divisão
através de um menu, com validação das entradas do utilizador.

Não requer base de dados, rede, autenticação nem dependências externas —
funciona apenas com a entrada e a saída padrão da consola.

## Executar

```bash
python main.py
```

Exemplo de sessão:

```
--- Calculadora ---
1) Adição (+)
2) Subtração (-)
3) Multiplicação (*)
4) Divisão (/)
5) Sair
Escolha uma opção: 1
Primeiro operando: 2
Segundo operando: 3
Resultado: 2 + 3 = 5
```

## Estrutura

| Módulo | Responsabilidade |
| --- | --- |
| `calculator/validation.py` | Lê e valida operandos (`Decimal`) e a opção do menu (número ou símbolo). |
| `calculator/operations.py` | Regras aritméticas, guarda de divisão por zero e formatação do resultado. |
| `calculator/cli.py` | Menu, prompts, mensagens de erro e ciclo até à opção de saída. |
| `calculator/errors.py` | Erros de domínio com mensagens prontas para o utilizador. |
| `main.py` | Ponto de entrada (`python main.py`). |

## Regras de validação

- **Operandos:** aceites inteiros (`12`), decimais (`3.5`) e negativos (`-7`).
  São rejeitados texto não numérico, entradas vazias e valores não finitos
  (`NaN`, `Infinity`), com mensagem clara e novo pedido de introdução.
- **Operações:** aceites o número do menu (`1`-`4`) ou o símbolo (`+`, `-`, `*`, `/`).
  Qualquer outra escolha é rejeitada com indicação de opção inválida e o menu
  é apresentado novamente.
- **Divisão:** divisor zero apresenta erro claro, não produz resultado e a
  aplicação permanece ativa.
- **Saída:** a opção `5` (ou `sair`) termina a aplicação sem executar
  operações pendentes.

Os cálculos usam `decimal.Decimal`, evitando artefactos de vírgula flutuante
(`0.1 + 0.2` apresenta `0.3`).

## Testes

Sem dependências externas, apenas `unittest` da biblioteca padrão:

```bash
python -m unittest discover -s tests -v
```
