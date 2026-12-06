# ADR 0003 — Parser OFX próprio, coberto por testes

## Contexto

A importação de extrato é a funcionalidade central do Meu Bolso. Arquivos OFX de bancos brasileiros raramente são XML bem formado: muitos usam o formato SGML, com tags sem fechamento e cabeçalho próprio. Além disso, cada banco varia em detalhes como separador decimal, codificação e presença do `FITID`. Poucas bibliotecas de OFX para Node.js são mantidas, e algumas exigem uma estrutura que os bancos não seguem, gerando falhas difíceis de explicar. O projeto também precisa ler CSV e devolver um resultado uniforme para a tela de pré-visualização.

## Decisão

Manter um parser OFX próprio, pequeno e testado, em vez de adotar uma biblioteca. Ele identifica o bloco de transações, extrai data, valor, descrição e `FITID`, aceita tanto SGML quanto XML e normaliza o valor para centavos inteiros. O mesmo contrato `ParseResult` é usado pelo parser de CSV: a saída contém as transações lidas, os erros por linha e a contagem de linhas ignoradas de propósito. Linhas problemáticas não derrubam a importação inteira; elas aparecem na pré-visualização. O `FITID` é preservado como `externalId` para a deduplicação. Os testes unitários usam arquivos representativos e cobrem valores negativos, datas inválidas e transações sem identificador.

## Consequências

Ganhamos controle sobre mensagens de erro, tolerância a formatos reais e previsibilidade no contrato usado pela pré-visualização. O parser evolui junto com os bancos usados de verdade, e os testes documentam os formatos suportados. O custo é manutenção: cada novo banco pode exigir um fixture e um ajuste, e somos responsáveis por bugs que uma biblioteca mantida pela comunidade talvez já tivesse resolvido. Também é preciso cuidado com codificação e com valores no formato brasileiro (`1.234,56`).

## Alternativas consideradas

- **Bibliotecas prontas de OFX:** reduziriam o código inicial, mas têm manutenção irregular e baixa tolerância a SGML de bancos específicos.
- **Parser XML genérico:** não lê SGML sem uma etapa de pré-processamento, o que apenas deslocaria a complexidade.
- **Conversão manual do arquivo pelo usuário:** transfere o problema para quem usa o app e contraria o objetivo de reduzir trabalho manual.
