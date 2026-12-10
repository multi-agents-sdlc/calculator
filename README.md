# calculator

Calculadora de consola em Python, sem dependências externas obrigatórias.

## Requisitos

- Python 3.10 ou superior (apenas biblioteca standard).

## Executar

```bash
python -m calculadora
```

Nesta fase inicial a aplicação arranca e imprime a mensagem e o prompt
provisórios. A lógica aritmética e o loop interativo são entregues nas tarefas
seguintes.

## Testes

```bash
python -m unittest discover -s tests
```

## Estrutura

```
calculadora/
    __init__.py     # pacote e exportação do contrato das operações
    __main__.py     # entrypoint de `python -m calculadora` (delega em cli.main)
    cli.py          # interação de consola (stdin/stdout/stderr, comandos de saída)
    operacoes.py    # contrato das operações: somar, subtrair, multiplicar, dividir
tests/
    test_cli.py       # arranque da aplicação e prompt inicial
    test_estrutura.py # estrutura do pacote e assinatura pública das operações
```

## Contrato das operações

`calculadora.operacoes` define, para `a: Numero` e `b: Numero`
(`Numero = int | float`):

| Função | Resultado |
| --- | --- |
| `somar(a, b)` | `a + b` |
| `subtrair(a, b)` | `a - b` |
| `multiplicar(a, b)` | `a * b` |
| `dividir(a, b)` | `a / b` (divisão real; `ZeroDivisionError` se `b == 0`) |
