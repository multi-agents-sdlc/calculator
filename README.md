# Calculator

Calculadora de consola em Python, com menu de operações aritméticas e tratamento
explícito de erros previsíveis (**divisão por zero**, **operandos inválidos** e
**opções inválidas**). Não usa base de dados, rede nem autenticação: apenas
entrada e saída padrão da consola.

## Uso

Requer Python 3.8+ (sem dependências de runtime).

```bash
python main.py
```

Exemplo de sessão:

```
===== Calculadora =====
  1 - Adição (+)
  2 - Subtração (-)
  3 - Multiplicação (x)
  4 - Divisão (/)
  5 - Sair
Escolha uma opção: 4
Primeiro número para Divisão: 10
Segundo número para Divisão: 0
Erro: Não é possível dividir por zero. Introduza um divisor diferente de 0.
===== Calculadora =====
...
Escolha uma opção: 5
A sair da calculadora. Até breve!
```

## Comportamento em erro

| Situação | Comportamento |
| --- | --- |
| Divisão por zero | Mensagem clara, nenhum resultado apresentado, aplicação permanece ativa e volta ao menu |
| Operando não numérico / vazio / `inf` / `nan` | Mensagem clara com exemplo de formato e nova solicitação do mesmo operando |
| Opção de menu inválida | Mensagem com as opções aceites (1–5) e menu reapresentado |
| Fim de entrada (Ctrl+D) ou Ctrl+C | Saída limpa, sem stack trace |

Entradas aceites como número: `3`, `-4`, `+8`, `2.5`, `2,5` (vírgula como
separador decimal) e notação científica (`1e3`).

## Estrutura

```
calculator/
  errors.py       Erros previsíveis com mensagens seguras para o utilizador
  operations.py   Regras de cálculo puras + descrição do menu
  validation.py   Normalização e validação de operandos
  cli.py          Menu, leitura/escrita na consola e ciclo de tratamento de erros
main.py           Ponto de entrada (python main.py)
tests/            Suite pytest (domínio, validação e integração da consola)
```

## Testes

```bash
pip install pytest
python -m pytest
```

A suite cobre as operações válidas, a divisão por zero, operandos inválidos,
opções inválidas, saída explícita e fim de entrada.
