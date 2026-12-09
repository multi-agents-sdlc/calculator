# calculator

Calculadora de consola em Python puro (apenas biblioteca padrão), sem base de
dados, rede ou autenticação.

## Estrutura

```
calculator/
  operations.py   # motor de cálculo puro (add, subtract, multiply, divide)
  console.py      # menu e fluxo de consola (run/main)
  __main__.py     # entrada para `python -m calculator`
tests/
  test_operations.py  # testes do motor de cálculo
  test_console.py     # testes do fluxo de consola
```

## Utilização

```bash
python -m calculator
```

Menu apresentado:

```
Calculadora
1 - Adição
2 - Subtração
3 - Multiplicação
4 - Divisão
5 - Sair
```

Comportamento:

- Os operandos aceitam ponto ou vírgula decimal (`2,5` é equivalente a `2.5`).
- Entradas não numéricas são rejeitadas com mensagem clara e o operando é
  solicitado novamente, sem terminar a aplicação.
- Divisão por zero apresenta uma mensagem de erro e regressa ao menu, sem
  calcular qualquer resultado.
- Uma opção inválida informa o utilizador e reapresenta o menu.
- A opção `5` termina a aplicação com código de saída `0`.

## Testes

Os testes usam apenas `unittest` e `io.StringIO`, pelo que não precisam de
serviços externos nem de dependências de terceiros.

```bash
# conjunto completo
python -m unittest discover -s tests -v

# apenas o motor de cálculo
python -m unittest tests.test_operations -v

# apenas o fluxo de consola
python -m unittest tests.test_console -v
```
