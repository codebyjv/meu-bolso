# ADR 0007: Insights por regras de negócio sobre os lançamentos

## Status

Aceito.

## Contexto

O Meu Bolso já guarda lançamentos, categorias, orçamentos e, a partir da entrega de recorrência, despesas fixas. Faltava transformar esse histórico em leitura: o usuário via números, mas precisava interpretar sozinho o que mudou e o que merecia atenção.

A ideia inicial era usar um modelo de linguagem para gerar os textos. Isso não se sustenta na hospedagem: as funções serverless não comportam um modelo local e uma chamada externa por acesso custaria dinheiro, adicionaria latência e poderia inventar números. Um insight errado sobre dinheiro é pior do que nenhum insight.

## Decisão

Os insights são calculados por regras determinísticas em SQL e em funções puras, sem modelo de linguagem.

O código se divide em duas camadas:

- `src/lib/insights.ts` recebe agregados já prontos (totais por categoria e por mês) e devolve `Insight[]`. Não acessa banco, o que permite testar cada regra com Vitest.
- `src/server/insights.ts` consulta os lançamentos dos últimos 7 meses, agrega por categoria, delivery e transporte, e chama as regras. Usa `getBudgetProgress` para a regra de orçamento.

Regras do MVP:

1. categoria que mais cresceu contra a média dos 3 meses anteriores, com aumento de pelo menos 20% e R$ 50,00;
2. gasto com delivery por palavra-chave na descrição (`ifood`, `rappi`, `keeta`, `uber eats`, `99food`) contra a média de 3 meses;
3. transporte em alta por 3 meses seguidos, somando categorias de transporte, carro, combustível, gasolina, uber e estacionamento;
4. despesas fixas acima de 50% da renda, usando lançamentos ligados a recorrências ativas ou, na ausência delas, heurística por nome de categoria;
5. economia em relação ao mês anterior, quando a despesa cai pelo menos 10% e R$ 100,00;
6. orçamento que passou de 90% (informativo) ou 100% (alerta), no máximo dois;
7. gasto atípico acima da média mais dois desvios padrão de 6 meses, com pelo menos 4 meses de histórico.

Cada regra exige histórico mínimo. Quando não há dados suficientes, ela não gera nada e a tela mostra um estado vazio explicando o motivo, em vez de preencher com número inventado. O detalhe de cada cartão mostra os valores que geraram a conclusão, e o link leva aos lançamentos filtrados quando faz sentido.

Os insights aparecem em `/insights`, com seletor de mês, e os três de maior impacto no dashboard.

## Consequências

O resultado é previsível, testável e barato: nenhuma chamada externa, nenhum custo por acesso. A mesma entrada gera sempre a mesma saída.

O custo é a limitação de linguagem: as frases são templates fixos, então não há variação de tom nem explicação em linguagem mais natural. Se um dia isso importar, um modelo pode reescrever o texto já calculado, sem assumir o cálculo.

As regras também precisam ser mantidas: palavras-chave de delivery e de transporte são heurísticas e podem errar com descrições fora do padrão. Por isso cada insight mostra o número e a origem, e o limite de histórico evita conclusões frágeis.

## Alternativas consideradas

- **Modelo de linguagem local:** exigiria GPU ou um servidor permanente, incompatível com o deploy atual.
- **Modelo externo por acesso:** custo por uso, latência e risco de número inventado.
- **Só mostrar gráficos:** não responde "o que mudou", que é a pergunta que o usuário faz ao abrir o app.
