# calculator

Aplicação de consola em Python para as quatro operações aritméticas básicas
(adição, subtração, multiplicação e divisão), com menu interativo no terminal.

## Requisitos

- Python 3.10 ou superior.
- Sem dependências externas em runtime (a biblioteca padrão é suficiente).
- Apenas para testes é necessário o módulo `unittest` (já incluído no Python);
  `pytest` é opcional.

## Estrutura do projeto

```
calculadora/
  __init__.py   # pacote (sem efeitos secundários na importação)
  __main__.py   # arranque via `python -m calculadora`
  main.py       # menu, ciclo de interação e ponto de entrada
main.py         # arranque via `python main.py`
tests/          # testes automatizados (unittest)
```

## Arranque

Ambos os comandos são equivalentes; devem ser executados a partir da raiz do
repositório:

```
python -m calculadora
python main.py
```

## Testes

O CI executa a suite com `unittest`:

```
python -m unittest discover -s tests
```
