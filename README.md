# Calculator

Calculadora de consola em Python com menu interativo para **adição**, **subtração**,
**multiplicação** e **divisão**.

## Requisitos

- Python 3.9 ou superior (sem dependências de runtime).

## Iniciar a calculadora

Na raiz do repositório:

```bash
python main.py
```

ou, em alternativa, como módulo:

```bash
python -m calculator
```

É apresentado o menu:

```text
=== Calculadora ===
  1) Adição (+)
  2) Subtração (-)
  3) Multiplicação (*)
  4) Divisão (/)
  5) Sair
```

Fluxo de utilização:

1. Escolher uma opção do menu (`1`–`4` para operações, `5` para sair).
2. Introduzir o **primeiro** e o **segundo** operando (inteiros, decimais com
   ponto ou vírgula; por exemplo `3`, `-2.5`, `1,5`).
3. A aplicação escreve o resultado, por exemplo `2 + 3 = 5`, e volta a mostrar
   o menu até o utilizador escolher `5) Sair`.

Comportamento face a erros (a aplicação nunca termina inesperadamente):

- Divisão por zero → mensagem `Não é possível dividir por zero...` e o menu
  continua disponível.
- Opção de menu inválida → `Opção inválida: ...` e o menu é reapresentado.
- Operando inválido (texto, vazio, `nan`, `inf`) → `Valor inválido: ...` e o
  menu é reapresentado.
- Fim da entrada (`Ctrl-D` / stdin fechado) → encerramento limpo, código de
  saída `0`.

## Executar os testes automatizados

Instalar a dependência de desenvolvimento e correr o pytest:

```bash
python -m pip install -r requirements-dev.txt
python -m pytest
```

Para correr apenas um ficheiro de teste:

```bash
python -m pytest tests/test_cli.py
```

## Estrutura do projeto

```text
main.py                    # ponto de entrada executável (python main.py)
calculator/
  __init__.py              # API pública do pacote
  __main__.py              # permite python -m calculator
  errors.py                # erros de domínio (divisão por zero, valor inválido)
  operations.py            # operações puras + registo das opções do menu
  parsing.py               # texto -> número e formatação do resultado
  cli.py                   # ciclo principal do menu em consola
tests/
  test_operations.py       # operações, erros e registo do menu
  test_parsing.py          # validação de operandos e formatação
  test_cli.py              # fluxo do menu (sucesso, erros, saída)
```

As operações aritméticas são funções puras em `calculator/operations.py`, o que
permite reutilizá-las noutros transportes (por exemplo, uma API HTTP) sem
alterar a camada de consola.
