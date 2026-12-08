# Catálogo de validação e mensagens de erro

Contrato único de validação de entrada da calculadora (dois operandos + um operador).
Fonte de verdade em código: [`src/errors.js`](../src/errors.js).
Regras aplicadas automaticamente por `npm run lint` e pelos testes
([`src/catalog-guard.js`](../src/catalog-guard.js)).

## Tabela caso → condição objetiva de deteção → mensagem → código interno

| Caso | Condição objetiva de deteção | Código interno | Mensagem ao utilizador |
| --- | --- | --- | --- |
| Operando vazio | O operando está ausente (`null`/`undefined`) ou, depois de remover espaços, tem comprimento zero. | `E_OPERAND_EMPTY` | O campo «{field}» está vazio. Introduza um número, por exemplo 12 ou 3,5. |
| Operando não numérico | O operando não é um número finito: número `NaN`/`Infinity` ou texto que não corresponde a um decimal simples (dígitos, sinal opcional, um único separador decimal). | `E_OPERAND_NOT_NUMERIC` | O valor introduzido em «{field}» não é um número válido. Introduza apenas números, por exemplo 12 ou 3,5, sem letras nem símbolos. |
| Operador vazio | O operador está ausente (`null`/`undefined`) ou, depois de remover espaços, tem comprimento zero. | `E_OPERATOR_EMPTY` | Não indicou qual a operação a realizar. Indique um dos operadores válidos: + - * /. |
| Operador inexistente / não suportado | O operador, depois de remover espaços, não pertence ao conjunto de operadores suportados (`+ - * /`). | `E_OPERATOR_UNSUPPORTED` | O operador «{operator}» não é válido. Indique um dos operadores válidos: + - * /. |
| Divisão por zero | O operador é `/` e o divisor é numericamente igual a zero. | `E_DIVISION_BY_ZERO` | Não é possível dividir por zero. Introduza um divisor diferente de zero. |
| Falha inesperada (fallback) | Qualquer falha não classificada pelo catálogo; garante que nunca são propagados detalhes internos. | `E_UNEXPECTED` | Não foi possível concluir o cálculo. Verifique os valores introduzidos e tente novamente. |

Placeholders:

- `{field}` → `primeiro operando` (operando da esquerda) ou `segundo operando` (operando da direita);
- `{operator}` → valor introduzido pelo utilizador, higienizado (`sanitizeForDisplay`: caracteres de controlo removidos, espaço colapsado, truncado a 24 caracteres);
- `{operators}` → lista literal `+ - * /`, derivada de `SUPPORTED_OPERATORS` (uma única definição partilhada).

## Ordem de validação

1. primeiro operando → `E_OPERAND_EMPTY` / `E_OPERAND_NOT_NUMERIC`
2. operador → `E_OPERATOR_EMPTY` / `E_OPERATOR_UNSUPPORTED`
3. segundo operando → `E_OPERAND_EMPTY` / `E_OPERAND_NOT_NUMERIC`
4. execução da operação → `E_DIVISION_BY_ZERO`

É reportado apenas o **primeiro** erro, para dar uma instrução de correção de cada vez.

## Regras de redação (verificadas automaticamente)

- Linguagem do utilizador: sem stack trace, sem nomes de exceções (`Error`, `Exception`, `throw`),
  sem tipos de dados (`NaN`, `undefined`, `string`), sem códigos internos (`E_*`) no texto.
- Toda a mensagem inclui uma **ação sugerida** (verbo: introduza, indique, altere, verifique, tente).
- Toda a mensagem termina com pontuação final e não contém placeholders por preencher.
- O valor ecoado do utilizador é higienizado e truncado, nunca interpolado em bruto.

## Contrato público de erro

```js
{ code: "E_DIVISION_BY_ZERO", message: "Não é possível dividir por zero. Introduza um divisor diferente de zero." }
```

- `code` é estável e destina-se a telemetria/logs; `message` é o texto apresentado.
- `evaluate()` nunca lança: devolve `{ ok: true, result }` ou `{ ok: false, error }`.
- `toPublicError(unknown)` mapeia qualquer falha inesperada para `E_UNEXPECTED`,
  descartando stack trace, `name`, `cause` e tipos internos.

## Múltiplos pontos de entrada

O pressuposto da task é um único ponto de entrada (CLI — `src/cli.js`).
Se surgirem novos transportes (API/UI), devem importar `evaluate`/`toPublicError` de
[`src/index.js`](../src/index.js) e **não** redigir mensagens próprias: o catálogo é a única
origem do texto, evitando divergência entre camadas.

## Como validar

```bash
npm test          # contrato, validação, cálculo e sessão (após erro, recuperação)
npm run lint      # sintaxe + regras de redação do catálogo
npm run typecheck # verificação estática
```
