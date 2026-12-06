# ADR 0001 — Valores monetários em centavos inteiros

## Contexto

O Meu Bolso soma lançamentos, calcula saldo de conta, compara meses, acompanha orçamento por categoria e importa valores vindos de extratos OFX e CSV. Todos esses caminhos passam por aritmética. Se os valores fossem `float`, erros de representação binária apareceriam em casos comuns: `0.1 + 0.2` não resulta exatamente em `0.3`, e uma sequência de somas pode acumular diferenças de centavos. Em um app de finanças, uma diferença de um centavo no saldo destrói a confiança do usuário, mesmo quando o dado de origem está correto. Também seria necessário decidir onde arredondar, o que cria inconsistência entre telas.

## Decisão

Armazenar todos os valores monetários como inteiros em centavos, usando campos `Int` no PostgreSQL: `amountCents` em `Entry`, `initialBalanceCents` em `Account` e `limitCents` em `Budget`. Os parsers convertem o valor lido do arquivo para centavos imediatamente, e toda soma, subtração e comparação acontece nessa unidade. A conversão para reais ocorre apenas na borda de apresentação, em funções centralizadas de formatação. Percentuais de orçamento e de categoria são calculados em cima dos inteiros e arredondados só para exibição.

## Consequências

As somas são exatas e determinísticas, independentemente da ordem dos lançamentos. Os testes de dinheiro podem comparar inteiros diretamente. Por outro lado, é preciso disciplina: qualquer novo campo monetário deve nascer em centavos, e quem for integrar com a API precisa entender que `15000` significa R$ 150,00. A formatação para o usuário e a entrada de dados exigem funções dedicadas. Valores muito grandes ficam limitados ao intervalo de `Int` (cerca de 2,1 bilhões de centavos, ou R$ 21 milhões), o que é suficiente para o escopo pessoal atual.

## Alternativas consideradas

- **`Float`/`Double`:** simples, mas inaceitável para dinheiro por causa do erro de arredondamento.
- **`Decimal` do Prisma/PostgreSQL:** preserva precisão decimal, porém adiciona conversões e serialização a cada consulta e não elimina a necessidade de definir regras de arredondamento na aplicação.
- **Strings decimais:** evitam erro binário, mas transferem a aritmética para bibliotecas externas e tornam comparações e ordenações mais custosas.
