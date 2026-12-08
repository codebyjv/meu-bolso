# ADR 0008: Saúde financeira calculada na hora, com a conta aberta

## Status

Aceito.

## Contexto

Uma nota de 0 a 100 sobre a saúde financeira é fácil de prometer e difícil de sustentar. Se o número não tiver origem clara, vira caixa-preta: o usuário não sabe o que melhorar e perde confiança na primeira vez que discordar. Também não faz sentido guardar uma tabela de notas históricas se o histórico pode ser recalculado a partir dos lançamentos, que já existem.

## Decisão

A nota é calculada sob demanda por `computeHealthScore` em `src/lib/health.ts`, função pura, a partir de um objeto de métricas montado em `src/server/health.ts`. A página `/health` calcula os últimos 6 meses de uma vez para desenhar a evolução, sem gravar nada.

Seis componentes somam 100 pontos:

| Componente | Peso | Nota cheia | Nota zero |
|---|---|---|---|
| Reserva de emergência | 25 | 6 meses de despesa média | sem conta marcada como reserva |
| Taxa de poupança | 25 | 20% da receita ou mais | despesa maior que a receita |
| Despesas fixas sobre a renda | 20 | até 20% da receita | 50% ou mais |
| Despesa sobre receita | 15 | até 70% | 100% ou mais |
| Regularidade dos gastos | 10 | variação de até 40% | 70% ou mais |
| Evolução do patrimônio | 5 | crescimento de 10% em 3 meses | sem crescimento |

Faixas: 0 a 39 crítica, 40 a 59 atenção, 60 a 79 saudável, 80 a 100 excelente. Cada componente aparece na tela com peso, pontos, barra e uma frase que mostra os números usados e o critério da nota.

Com menos de 2 meses de lançamentos ou sem receita no mês, a nota não é exibida: `insufficientData` fica verdadeiro e a tela explica o que falta. O mesmo vale para o gráfico, que mostra os meses sem dados como indisponíveis em vez de zero.

A reserva de emergência vem das contas marcadas com `Account.reserve`, somando o saldo delas. Sem essa marcação, o componente zera e o detalhe ensina onde marcar. As despesas fixas vêm dos lançamentos ligados a recorrências ativas; quando não há nenhuma, a tela avisa que está usando a heurística por nome de categoria.

Os saldos históricos são reconstruídos com `getAccountBalances(userId, { asOf })`, que aplica a mesma regra de saldo limitada à data de corte. Assim o gráfico de evolução usa os lançamentos reais, não uma tabela paralela.

## Consequências

O número é auditável: qualquer pessoa consegue refazer a conta a partir dos componentes exibidos. Como não há persistência, não existe risco de nota antiga divergir dos lançamentos corrigidos depois.

O custo é processar 6 meses de lançamentos a cada visita e rodar algumas consultas de saldo por mês do gráfico. No volume de um app pessoal isso é irrelevante. Se crescer, a mesma função pura permite cachear por usuário e mês sem mudar a regra.

A nota também herda as limitações declaradas: não considera dívida de cartão, porque o app não acompanha fatura, e depende de a reserva estar marcada corretamente. A tela deixa isso explícito em vez de esconder.

## Alternativas consideradas

- **Tabela de notas mensais:** criaria uma segunda verdade e exigiria recálculo sempre que um lançamento antigo fosse corrigido.
- **Nota só do mês atual:** mais simples, mas não mostra se o usuário está melhorando ou piorando.
- **Score proprietário de bureau de crédito:** opaco, fora do controle do usuário e incompatível com um app local de finanças pessoais.
