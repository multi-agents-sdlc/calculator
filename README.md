# Calculator

Calculadora de consola em Python com menu interativo para adição, subtração,
multiplicação e divisão.

- Sem base de dados, rede ou autenticação: funciona apenas com a entrada e a
  saída padrão (stdin/stdout).
- Sem dependências externas.
- Depois de cada operação (ou erro) o menu é reapresentado, o que permite
  encadear operações sem reiniciar a aplicação.

## Pré-requisitos

| Requisito | Versão / Notas |
| --- | --- |
| Python | 3.9 ou superior (`python3 --version` para confirmar) |
| Dependências | Nenhuma — não é necessário `pip install` |
| Serviços externos | Nenhum (sem base de dados, rede ou autenticação) |

## Como executar

A partir da raiz do repositório:

```bash
python3 calculator.py
```

Em sistemas onde o interpretador se chama apenas `python`:

```bash
python calculator.py
```

A aplicação arranca e apresenta o menu:

```
=== Calculadora ===
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  5 - Sair
Escolha uma opção:
```

Para terminar basta escolher a opção `5` (ou premir `Ctrl+C`).

## Utilização

O fluxo é sempre o mesmo:

1. Escolher a operação pelo número do menu.
2. Introduzir o primeiro número e premir `Enter`.
3. Introduzir o segundo número e premir `Enter`.
4. Ler o resultado; o menu é apresentado novamente.

Os números são aceites na forma inteira (`7`) ou decimal (`2.5`).
O separador decimal pode ser ponto ou vírgula (`2,5` é equivalente a `2.5`).

### Adição (opção 1)

```
=== Calculadora ===
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  5 - Sair
Escolha uma opção: 1
Primeiro número: 5
Segundo número: 3
Resultado (Adição): 8
```

### Subtração (opção 2)

```
Escolha uma opção: 2
Primeiro número: 5
Segundo número: 3
Resultado (Subtração): 2
```

### Multiplicação (opção 3)

```
Escolha uma opção: 3
Primeiro número: 6
Segundo número: 7
Resultado (Multiplicação): 42
```

### Divisão (opção 4)

```
Escolha uma opção: 4
Primeiro número: 8
Segundo número: 2
Resultado (Divisão): 4
```

A divisão usa até 12 dígitos significativos, pelo que resultados não exatos são
apresentados de forma legível:

```
Escolha uma opção: 4
Primeiro número: 1
Segundo número: 3
Resultado (Divisão): 0.333333333333
```

### Saída (opção 5)

```
Escolha uma opção: 5
A encerrar a calculadora. Até breve!
```

A aplicação termina com código de saída `0` e não executa operações pendentes.

## Mensagens de erro

A aplicação mantém-se ativa perante entradas inválidas.

**Divisão por zero** — não é calculado qualquer resultado e o menu é
reapresentado:

```
Escolha uma opção: 4
Primeiro número: 10
Segundo número: 0
Erro: não é possível dividir por zero.
```

**Operando não numérico** — a entrada é rejeitada e o mesmo operando é pedido
novamente:

```
Escolha uma opção: 1
Primeiro número: abc
Entrada inválida: 'abc' não é um número. Introduza um valor numérico (ex.: 4 ou 2.5).
Primeiro número: 2
Segundo número: 3
Resultado (Adição): 5
```

**Opção de menu inválida** — é indicada a opção inválida e o menu é novamente
apresentado:

```
Escolha uma opção: 9
Opção inválida: '9'. Escolha uma opção de 1 a 5.

=== Calculadora ===
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  5 - Sair
Escolha uma opção:
```

**Fim da entrada (EOF)** — se a entrada terminar (por exemplo, ao redirecionar
um ficheiro), a aplicação encerra de forma limpa:

```
Entrada terminada. A encerrar a calculadora.
```

## Testes

Os testes usam apenas a biblioteca padrão (`unittest`) e cobrem o menu, as
quatro operações, divisão por zero, entrada não numérica, opção inválida e
saída:

```bash
python3 -m unittest discover -s tests -v
```

## Estrutura

```
calculator.py            # aplicação executável (menu + operações)
tests/test_calculator.py # testes de comportamento da aplicação
```
