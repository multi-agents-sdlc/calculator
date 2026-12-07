# Histórico de cálculos da sessão

Cada cálculo executado com sucesso no terminal cria um registo com:

- **posição** sequencial (1-based) dentro da sessão ativa;
- **expressão** tal como foi introduzida;
- **resultado** já formatado para apresentação.

O registo não altera o resultado nem o formato de saída do cálculo
(`expressão = resultado`).

## Comandos

| Comando            | Comportamento                                                       |
| ------------------ | ------------------------------------------------------------------- |
| `/history` (`/historico`) | Lista os registos por ordem cronológica.                     |
| `/history <posição>` (`/historico <posição>`) | Apresenta a expressão e o resultado desse registo. |
| `/exit` (`/quit`, `/sair`) | Termina a sessão.                                            |

## Casos-limite

- **Histórico vazio:** é impressa a mensagem `Sem cálculos registados nesta sessão.`
  e a sessão volta ao prompt, pronta para novos cálculos.
- **Acima do limite de apresentação:** são listados os registos mais recentes até
  ao limite e é impressa uma linha final com o total de registos da sessão.
- **Igual ou abaixo do limite:** todos os registos são listados e não é impressa
  qualquer indicação de omissão.
- **Posição inexistente ou inválida:** é devolvida uma mensagem de erro em texto
  plano; o histórico e o último resultado apresentado não são alterados.
- **Âmbito:** o histórico existe apenas em memória, na sessão ativa. Uma nova
  sessão começa sempre com o histórico vazio (sem persistência).

As consultas são apenas de leitura: nunca removem nem consomem registos.

## Limite de apresentação

Valor em uso: **10 registos** (`HISTORY_DISPLAY_LIMIT`, em `src/history.js`).

Assunção: o valor não foi ainda acordado com o dono do produto (task #79). Até
essa definição, usa-se este valor fixo documentado, sem introduzir configuração
nova (nem flags, nem variáveis de ambiente). Os testes usam o mesmo limite de
apresentação, pelo que a alteração do valor não exige mudanças nos testes de
fronteira.
