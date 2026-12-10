# calculator

Calculadora de consola em Python (sem dependências externas).

## Estrutura

```
calculadora/
├── __init__.py   # pacote e exports públicos
├── __main__.py   # execução via `python -m calculadora`
├── app.py        # ponto de entrada: main()
└── entrada.py    # leitura dos inputs e EntradaCalculo
tests/            # suite unittest
```

## Uso

```bash
python -m calculadora
```

A aplicação pede, por esta ordem, o primeiro operando, o operador (`+`, `-`,
`*`, `/`) e o segundo operando, guarda os três valores numa `EntradaCalculo` e
termina com código de saída `0`.

## Testes

```bash
python -m unittest discover -s tests
```
