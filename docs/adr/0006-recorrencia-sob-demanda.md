# ADR 0006: Transações recorrentes geradas sob demanda

## Status

Aceito.

## Contexto

Aluguel, assinaturas, academia e salário se repetem todo mês. Sem recorrência, o usuário redigita os mesmos lançamentos ou espera a importação do extrato, e os relatórios ficam incompletos no começo do mês. A ferramenta precisa saber o que é despesa fixa para calcular a nota de saúde financeira e gerar insights honestos.

O app roda em funções serverless na Vercel, onde agendamento é limitado no plano gratuito e não convém depender dele para o produto funcionar.

## Decisão

Criar `RecurringRule` com descrição, valor, tipo, conta, categoria, frequência (`DAILY`, `WEEKLY`, `MONTHLY`, `YEARLY`), intervalo em unidades da frequência, início, fim opcional, próxima data e as flags `autoPost` e `active`. `RecurringSkip` guarda ocorrências puladas pelo usuário.

A geração acontece sob demanda, em `ensureRecurringEntries(userId)`, chamada no layout da área logada. Ao abrir o app, o servidor calcula as ocorrências vencidas até hoje, cria os lançamentos com `status = CONFIRMED` e `recurringRuleId`, respeita o fim do contrato e as datas puladas, e avança `nextRunDate`.

A operação é idempotente: antes de criar, compara as datas com os lançamentos já existentes daquela regra, então abrir o app várias vezes não duplica nada. Ocorrências futuras não viram lançamento; a tela mostra apenas a próxima data.

O cálculo de datas fica isolado em `src/lib/recurring.ts`, sem acesso a banco, com teste unitário para fim de mês, ano bissexto e intervalo maior que um.

## Consequências

A recorrência funciona sem cron, sem fila e sem configuração extra na Vercel, e a conta demo continua somente leitura porque a geração é ignorada para ela. Como consequência, os lançamentos previstos só aparecem quando alguém abre o app. Para um app pessoal isso é aceitável, e a mesma função pode ser chamada por um cron no futuro sem mudar a regra de negócio.

A idempotência custa uma consulta por regra com ocorrência vencida, o que é barato no volume de um usuário. O modelo também permite que o usuário pause a regra ou pule uma ocorrência sem perder o histórico do que já foi lançado.

Lançamentos gerados herdam valor e categoria da regra no momento da criação. Se a regra mudar depois, os lançamentos antigos permanecem como estavam, o que preserva o histórico, mas exige que a edição deixe claro que só as próximas ocorrências mudam.

## Alternativas consideradas

- **Cron diário:** dependeria de configuração externa e de o plano da hospedagem permitir a frequência necessária.
- **Gerar tudo no cadastro, incluindo o futuro:** encheria a lista de lançamentos que ainda não aconteceram e distorceria os relatórios do mês.
- **Tabela de ocorrências materializadas:** mais controle sobre cada parcela, com complexidade maior do que o problema atual pede.
