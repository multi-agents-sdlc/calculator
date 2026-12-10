# calculator

Calculadora aritmética de consola escrita em Python 3 (sem dependências externas).

## Estado actual

Esqueleto do projeto: ponto de entrada executável com um REPL que lê uma linha,
apresenta o prompt `> ` e termina de forma limpa. As operações aritméticas
(adição, subtração, multiplicação e divisão) são implementadas nas iterações
seguintes — por agora, qualquer expressão devolve uma mensagem de entrada
inválida, sem terminar a aplicação.

## Executar

```bash
python main.py
```

Comandos de saída: `q`, `quit`, `exit` ou `sair` (maiúsculas/minúsculas são
indiferentes). Uma linha vazia volta a apresentar o prompt. `Ctrl-D` (fim de
input) ou `Ctrl-C` também terminam a aplicação com código de saída `0`.

## Testes

```bash
python -m unittest discover -s tests
```

A suite usa apenas `unittest` da biblioteca padrão e não requer instalação de
dependências.
