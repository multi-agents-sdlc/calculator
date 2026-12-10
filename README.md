# calculator

Calculadora aritmética de consola, escrita em Python 3 e usando **apenas a
biblioteca padrão** (sem dependências externas, sem `requirements.txt`).

## Utilização

Requisitos: Python 3.8 ou superior.

```bash
python3 main.py
```

O programa imprime uma mensagem inicial:

```
Calculadora de consola. Exemplo de expressão: 2 + 3
```

O ciclo interativo de leitura de expressões (`2 + 3`, `10 - 4`, `6 * 7`,
`8 / 2`), a divisão por zero e os comandos de saída são adicionados nas tarefas
seguintes desta user story.

## Estrutura

| Caminho | Responsabilidade |
|---|---|
| `main.py` | Ponto de entrada. Apenas arranca a aplicação e delega em `calculator.cli.run()`. Não contém lógica de cálculo. |
| `calculator/__init__.py` | Definição do pacote e respetivas responsabilidades. |
| `calculator/cli.py` | Ciclo de interação com o utilizador (destino da delegação do ponto de entrada). |
| `calculator/parser.py` | Contrato do parsing de expressões (`ParseError`, `Expression`). |
| `calculator/operations.py` | Contrato das operações aritméticas (`+`, `-`, `*`, `/`). |
| `tests/` | Testes de arranque e estrutura do projeto. |

## Testes

```bash
python3 -m unittest discover -s tests
```
