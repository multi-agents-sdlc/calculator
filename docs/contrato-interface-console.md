# Contrato da Interface de Consola — Calculadora

Contrato observável da aplicação de consola (stdin/stdout) da calculadora em Python.

Este documento define **apenas** o contrato de interface: menu de operações, formato de
leitura dos dois operandos, formato de apresentação do resultado e mensagens de erro
padronizadas. A aritmética **não** é especificada nem implementada aqui.

## Âmbito

- Aplicação de consola, Python 3.10 ou superior, apenas biblioteca padrão.
- Sem dependências externas obrigatórias e sem interface gráfica.
- Entrada lida de `stdin`, linha a linha (uma leitura por linha).
- Todo o texto interativo (menu, prompts, resultados e erros) é escrito em `stdout`,
  para que o comportamento seja determinístico e testável.
- O processo nunca termina por causa de input do utilizador; só termina na opção de
  saída ou em EOF (fim de `stdin`).

## 1. Menu de operações

O menu é apresentado no arranque e novamente após cada operação (sucesso ou erro),
exceto quando o utilizador escolhe a saída.

```text
=== Calculadora ===
1 - Adição
2 - Subtração
3 - Multiplicação
4 - Divisão
0 - Sair
```

| Opção | Operação      | Expressão aplicada aos operandos |
|-------|---------------|----------------------------------|
| `1`   | Adição        | `a + b`                          |
| `2`   | Subtração     | `a - b`                          |
| `3`   | Multiplicação | `a * b`                          |
| `4`   | Divisão       | `a / b`                          |
| `0`   | Sair          | não aplica operação; termina     |

Regras da opção:

- A linha lida é normalizada com `strip()` antes de ser interpretada.
- São válidas exatamente as opções `0`, `1`, `2`, `3` e `4`.
- Qualquer outro conteúdo é opção inválida, incluindo linha vazia, `5`, `-1`, `1.0`,
  `um` ou `0x1`. A comparação é textual, pelo que não há conversão numérica da opção.

## 2. Formato de entrada dos operandos

Quando a opção escolhida é `1`, `2`, `3` ou `4`, a aplicação solicita exatamente dois
operandos, por esta ordem:

```text
Escolha uma opção: <opção>
Introduza o primeiro operando: <número>
Introduza o segundo operando: <número>
```

- **Ordem:** o primeiro valor lido é o operando `a` (esquerda) e o segundo é o operando
  `b` (direita). A operação é sempre aplicada como `a <operação> b`, o que torna a
  subtração e a divisão não comutativas e sem ambiguidade.
- **Tipo aceite:** número real escrito em notação decimal, opcionalmente com sinal
  (`+` ou `-`). O separador decimal é o ponto (`.`). Não são aceites separador de
  milhares, expoente, símbolo de moeda, unidades ou espaços internos.
- **Normalização:** a linha é convertida com `strip()` antes da validação; espaços
  antes e depois do número são tolerados.
- **Gramática:**

```text
^[+-]?(\d+(\.\d+)?|\.\d+)$
```

Exemplos aceites: `12`, `-3`, `+7`, `0`, `3.5`, `-0.25`, `.5`.

Exemplos rejeitados: `` (linha vazia), `abc`, `1,5`, `1e3`, `12.`, `--3`, `1 000`,
`NaN`, `inf`, `R$ 5`.

- Os valores são convertidos para `float` para permitir decimais. Não há rejeição de
  valores pelo seu tamanho; a precisão é a do `float` binário.

## 3. Formato de saída do resultado

Numa operação concluída com sucesso, é escrita **uma única linha**:

```text
Resultado: <valor>
```

Regra de formatação de `<valor>` (determinística e sem separador de milhares):

```python
texto = f"{valor:.10f}"            # arredonda a 10 casas decimais
texto = texto.rstrip("0").rstrip(".")  # remove zeros e ponto finais
if texto in ("", "-0", "-"):       # evita "-0" e saída vazia
    texto = "0"
```

Consequências da regra:

- Inteiros são apresentados sem parte decimal (`Resultado: 5`).
- São apresentadas até 10 casas decimais, sem zeros supérfluos
  (`Resultado: 0.3` para `0.1 + 0.2`).
- O sinal negativo aparece apenas quando o valor é negativo; nunca é escrito `-0`.
- Nunca é impresso `NaN`, `inf`, expoente ou símbolo de moeda.

Exemplos (contrato, não aritmética):

| Expressão | Linha de saída      |
|-----------|---------------------|
| `2 + 3`   | `Resultado: 5`      |
| `7 - 10`  | `Resultado: -3`     |
| `1.5 * 2` | `Resultado: 3`      |
| `1 / 4`   | `Resultado: 0.25`   |

Após apresentar o resultado, a aplicação regressa ao menu.

## 4. Mensagens de erro padronizadas

Todas as mensagens de erro têm o prefixo `Erro: `, ocupam uma única linha e não
interrompem a aplicação: após o erro o fluxo regressa ao menu, à exceção da saída
pedida pelo utilizador. Nenhuma mensagem de erro expõe traceback.

| Cenário                  | Mensagem                                                    | Efeito no fluxo                                        |
|--------------------------|-------------------------------------------------------------|--------------------------------------------------------|
| Opção inválida           | `Erro: opção inválida. Escolha 0, 1, 2, 3 ou 4.`            | volta ao menu; não são pedidos operandos               |
| Operando não numérico    | `Erro: entrada inválida. Introduza um número (ex.: 12, 3.5, -0.25).` | cancela a operação; volta ao menu              |
| Divisão por zero         | `Erro: divisão por zero não é permitida.`                   | não calcula resultado; volta ao menu                   |

Regras adicionais:

- **Opção inválida:** a mensagem é a única saída antes do menu reaparecer; não é lida
  nenhuma linha de operando.
- **Operando não numérico:** os dois operandos são sempre pedidos na mesma sessão de
  operação; se qualquer um deles for inválido, a operação é cancelada e ambos voltam a
  ser pedidos na tentativa seguinte (não há reaproveitamento parcial de valores).
- **Divisão por zero:** os dois operandos são lidos, o divisor (`b`) é comparado com
  zero e, se for zero, o resultado nunca é impresso.
- Linha vazia no prompt de operando é tratada como operando não numérico.
- Qualquer erro mantém a aplicação ativa; o utilizador pode tentar novamente.

## 5. Saída da aplicação

- A opção `0` escreve `A sair.` e termina o processo com código de saída `0`.
- EOF em `stdin` (por exemplo `Ctrl+D`) é tratado como pedido de saída, escreve
  `A sair.` e termina com código de saída `0`.
- Nenhum outro caminho de input provoca terminação inesperada.

## 6. Sessões de referência

Sucesso (adição) e saída limpa:

```text
=== Calculadora ===
1 - Adição
2 - Subtração
3 - Multiplicação
4 - Divisão
0 - Sair
Escolha uma opção: 1
Introduza o primeiro operando: 2
Introduza o segundo operando: 3
Resultado: 5
=== Calculadora ===
1 - Adição
2 - Subtração
3 - Multiplicação
4 - Divisão
0 - Sair
Escolha uma opção: 0
A sair.
```

Opção inválida, seguida de operação válida:

```text
Escolha uma opção: 5
Erro: opção inválida. Escolha 0, 1, 2, 3 ou 4.
=== Calculadora ===
...
Escolha uma opção: 3
Introduza o primeiro operando: 4
Introduza o segundo operando: 2.5
Resultado: 10
```

Operando não numérico:

```text
Escolha uma opção: 2
Introduza o primeiro operando: dez
Erro: entrada inválida. Introduza um número (ex.: 12, 3.5, -0.25).
=== Calculadora ===
...
```

Divisão por zero:

```text
Escolha uma opção: 4
Introduza o primeiro operando: 8
Introduza o segundo operando: 0
Erro: divisão por zero não é permitida.
=== Calculadora ===
...
```

## 7. Resumo dos critérios cobertos

| Requisito do contrato                                   | Secção |
|---------------------------------------------------------|--------|
| Opções explícitas para as quatro operações e saída       | 1      |
| Ordem e tipo inequívocos dos dois operandos              | 2      |
| Regra clara de apresentação do resultado                 | 3      |
| Mensagens padronizadas para opção inválida, entrada não numérica e divisão por zero | 4 |
| Terminação limpa na opção de saída                       | 5      |
| Funciona em consola, sem GUI nem dependências obrigatórias | Âmbito |
