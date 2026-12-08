# ADR 0005: Caixinhas (Finanças) por transferência entre contas

## Status

Aceito.

## Contexto

Bancos digitais viraram o padrão para guardar dinheiro separado: caixinhas, cofrinhos, reservas com nome e meta. Quem usa o Meu Bolso precisa registrar esse dinheiro sem que ele apareça como despesa, porque o valor continua sendo do usuário; ele só mudou de lugar dentro do próprio patrimônio.

O modelo existente já tinha `EntryKind.TRANSFER`, mas a transferência era um lançamento solto, ligado a uma única conta e sem destino. O saldo global ignorava transferências, o que estava correto, porém impedia saber quanto havia em cada lugar.

## Decisão

Uma caixinha é uma `Account` com `type = SAVINGS`. O dinheiro entra e sai por `Entry` com `kind = TRANSFER`, `accountId` de origem e o novo campo `transferAccountId` como destino.

Com isso:

- transferência continua fora dos totais de receita e despesa, então guardar dinheiro não infla gasto nem reduz receita;
- o saldo de cada conta passa a ser calculado em `src/server/balances.ts`: saldo inicial + receitas - despesas - transferências enviadas + transferências recebidas;
- transferência antiga, sem destino, conta apenas como saída da conta de origem;
- a reserva de emergência é a soma das contas marcadas com `Account.reserve`, independentemente do tipo;
- caixinha criada pela tela nasce com saldo inicial zero, para não criar dinheiro do nada. Todo valor entra por transferência.

A tela fica em `/finances`, com total guardado, total da reserva, meta por caixinha, guardar, resgatar e histórico recente.

## Consequências

O usuário controla o dinheiro separado sem poluir o relatório de gastos, e a reserva de emergência passa a ter uma fonte real para a nota de saúde financeira. O histórico de movimentações sai de graça, porque é o mesmo livro de lançamentos.

O custo é depender de disciplina: quem criar uma caixinha com saldo inicial maior do que zero aumenta o patrimônio total sem uma saída correspondente. A tela de criação não oferece esse campo justamente para evitar o erro.

Transferências entre contas do usuário movem dinheiro dentro do patrimônio e não alteram o saldo global. Uma transferência para fora do app, registrada sem destino, reduz o saldo da conta de origem: é o comportamento correto para dinheiro que saiu, mas ela não pode ser confundida com uma despesa categorizada.

## Alternativas consideradas

- **Caixinha com saldo próprio, fora do livro de lançamentos:** mais simples de ler, mas cria duas verdades sobre o mesmo dinheiro e perde o histórico.
- **Marcar a transferência como despesa:** distorceria os relatórios e a nota de saúde, além de sugerir que guardar dinheiro é gasto.
- **Duas linhas por transferência, uma em cada conta:** modelagem contábil mais completa, porém duplica lançamentos e complica edição e exclusão.
