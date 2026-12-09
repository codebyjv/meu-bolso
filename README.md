# Meu Bolso

Controle financeiro pessoal com importação de extrato OFX/CSV, categorização automática e orçamento mensal.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-green?style=flat-square)](LICENSE)

## Sobre o projeto

Muita gente começa a controlar as finanças em uma planilha. Funciona bem no começo, mas vira trabalho manual: cada compra precisa ser digitada e cada linha do extrato bancário precisa ser lida e categorizada à mão. No fim do mês, conciliar saldo, gastos por categoria e orçamento é mais lento do que deveria.

O Meu Bolso foi construído para reduzir esse trabalho. Ele centraliza contas, categorias e lançamentos, importa o extrato do banco (OFX ou CSV), mostra uma pré-visualização antes de salvar, evita duplicidades e aplica regras de categorização por descrição. O dashboard resume o que aconteceu no mês e como ele se compara ao anterior.

## Screenshots

A interface segue a identidade Papel-Moeda & Grid Suíço: superfície de papel, linhas de 2 px, sombras duras sem desfoque e números em JetBrains Mono para valores, datas e códigos.

| Dashboard | Importação de extrato |
| --- | --- |
| ![Dashboard com saldo, gráficos e lançamentos recentes](docs/screenshots/dashboard.png) | ![Pré-visualização de um extrato OFX com categorias sugeridas](docs/screenshots/import.png) |

| Lançamentos | Orçamento |
| --- | --- |
| ![Lista de lançamentos com filtros](docs/screenshots/entries.png) | ![Orçamento por categoria com barras de progresso](docs/screenshots/budgets.png) |

| Finanças | Recorrentes |
| --- | --- |
| ![Caixinhas com saldo, meta e reserva de emergência](docs/screenshots/finances.png) | ![Regras de transações recorrentes com próxima data](docs/screenshots/recurring.png) |

| Insights | Saúde financeira |
| --- | --- |
| ![Insights do mês com alertas e valores](docs/screenshots/insights.png) | ![Nota de saúde financeira com evolução e componentes](docs/screenshots/health.png) |

| Login | Ajustes |
| --- | --- |
| ![Tela de login em papel-moeda com carimbo de demonstração](docs/screenshots/login.png) | ![Ajustes de contas, categorias e regras](docs/screenshots/settings.png) |

<img src="docs/screenshots/dashboard-mobile.png" alt="Dashboard no celular" width="320" />

| Comando rápido | Teclado mobile |
| --- | --- |
| ![Comando rápido aberto com a sintaxe de lançamento](docs/screenshots/command-bar.png) | ![Teclado numérico mecânico com carimbos de categoria](docs/screenshots/keypad-mobile.png) |

## Funcionalidades

- **Comando rápido:** `Ctrl/Cmd + K` abre um terminal para lançar com uma linha, como `-42,50 almoço pix`. O sinal define entrada ou saída, a descrição vira o lançamento e a categoria é sugerida pelas regras existentes.
- **Teclado mobile:** teclado numérico mecânico com seletores em formato de carimbo, sinal de entrada/saída e categorias filtradas pelo tipo do lançamento.
- **Autenticação:** login e registro com sessão em cookie assinado. O cadastro recusa um e-mail já existente com uma mensagem clara, inclusive quando dois cadastros acontecem ao mesmo tempo.
- **Recuperação de senha:** envio de link por e-mail com validade de 60 minutos e uso único.
- **Exclusão de conta:** em Ajustes > Conta, com confirmação por senha e digitação de `EXCLUIR`. Apaga contas, lançamentos, categorias, regras e orçamentos em cascata.
- **Envio de e-mails:** via Resend quando há chave configurada, com fallback para o console em desenvolvimento.
- **Contas:** cadastro de contas com saldo inicial, incluindo arquivamento.
- **Categorias:** categorias de receita e despesa com cor.
- **Lançamentos:** receitas, despesas e transferências, com filtros por período, conta, categoria e tipo.
- **Importação de extrato:** OFX e CSV com pré-visualização, deduplicação pelo identificador do banco e categorização automática por regras.
- **Orçamento mensal:** limite por categoria, com acompanhamento do gasto.
- **Dashboard:** saldo, gastos do mês, comparativo com o mês anterior, gráfico por categoria e evolução dos últimos 6 meses.
- **Finanças (caixinhas):** contas do tipo SAVINGS para separar dinheiro em cofrinhos, com meta, total guardado e reserva de emergência. Guardar e resgatar são transferências, portanto não entram como despesa e não inflam o patrimônio.
- **Transações recorrentes:** aluguel, assinaturas e salário com frequência diária, semanal, mensal ou anual, início e fim opcionais. As ocorrências vencidas são geradas ao abrir o app, com opção de pular ou pausar.
- **Insights:** leitura dos lançamentos com regras de negócio, como categoria que mais cresceu, gasto com delivery, despesas fixas sobre a renda, economia em relação ao mês anterior e orçamento estourado.
- **Saúde financeira:** nota de 0 a 100 com seis componentes (reserva, poupança, despesas fixas, despesa sobre receita, regularidade e evolução do patrimônio), com a conta aberta e evolução de 6 meses.
- **Exportação CSV:** download dos lançamentos para análise externa.

## Demo

> **Demo:** [meu-bolso-mocha.vercel.app](https://meu-bolso-mocha.vercel.app)

A conta de demonstração é somente leitura: dá para navegar, filtrar, abrir a pré-visualização de uma importação e conhecer o dashboard, mas as alterações não são salvas e a conta não pode ser excluída. Crie uma conta gratuita para testar o fluxo completo. As credenciais são criadas pelo seed:

| Campo | Valor |
| --- | --- |
| E-mail | `demo@meubolso.app` |
| Senha | `demo1234` |

Essas credenciais servem apenas para o ambiente local ou de demonstração. Não reutilize essa senha em produção.

## Stack

| Camada | Tecnologia | Por que |
| --- | --- | --- |
| Interface | Next.js 15 (App Router) + React 19 | Server Components e Server Actions reduzem o JavaScript enviado ao cliente e simplificam formulários e mutações. |
| Linguagem | TypeScript | Tipagem de valores monetários, parsers e contratos entre servidor e cliente. |
| Estilo | Tailwind CSS 3 | UI consistente sem espalhar CSS por vários arquivos. |
| Banco | PostgreSQL | Modelo relacional com constraints (por exemplo, unicidade de `externalId` por usuário). |
| ORM | Prisma 6 | Schema tipado, migrations versionadas e consultas legíveis. |
| Autenticação | jose + bcryptjs | Sessão assinada em cookie e hash de senha sem dependência de um provedor externo. |
| Validação | Zod | Validação de formulários e de arquivos importados na borda do sistema. |
| Gráficos | Recharts | Gráficos de categoria e evolução mensal com componentes React. |
| Testes | Vitest + Playwright | Testes unitários rápidos e fluxos de ponta a ponta no navegador. |

## Arquitetura

A aplicação segue o App Router do Next.js. As páginas são Server Components que leem dados via Prisma; as mutações passam por Server Actions, que validam a sessão no servidor antes de gravar. O cookie de sessão é `httpOnly` e assinado, então o navegador não consegue ler nem alterar seu conteúdo. Valores monetários circulam como inteiros (centavos) desde o parser até o banco.

```mermaid
flowchart LR
  subgraph App["Aplicação"]
    B[Navegador] --> N["Next.js 15<br/>Server Components / Server Actions"]
    N --> P[Prisma 6]
    P --> DB[(PostgreSQL)]
  end

  subgraph Import["Importação de extrato"]
    U[Upload OFX ou CSV] --> PAR["Parser OFX/CSV"]
    PAR --> PV["Pré-visualização<br/>deduplicação + categorização"]
    PV --> SV[(Salvar lançamentos)]
  end

  N -.-> U
  SV -.-> DB
```

## Decisões técnicas

- **Valores em centavos inteiros.** Preços e saldos são armazenados como `Int` (`amountCents`, `initialBalanceCents`, `limitCents`) para evitar erros de arredondamento de ponto flutuante em somas e orçamentos. A conversão para reais acontece apenas na exibição. Detalhes no [ADR 0001](docs/adr/0001-centavos-inteiros.md).
- **Sessão em cookie assinado (jose), não JWT no localStorage.** O token fica em um cookie `httpOnly`, fora do alcance de JavaScript, o que reduz a exposição a XSS. A verificação acontece no servidor a cada requisição. Detalhes no [ADR 0002](docs/adr/0002-sessao-em-cookie-assinado.md).
- **Parser OFX próprio e testado, em vez de biblioteca.** Extratos brasileiros misturam SGML e XML, e as bibliotecas disponíveis variam bastante no que aceitam. Um parser pequeno, coberto por testes com arquivos reais, dá previsibilidade e mensagens de erro melhores. Detalhes no [ADR 0003](docs/adr/0003-parser-ofx-proprio.md).
- **Recuperação de senha com token de uso único.** O link enviado por e-mail carrega um token aleatório de 32 bytes, e o banco guarda apenas o hash SHA-256, com validade de 60 minutos. A resposta é sempre a mesma, para não revelar se o e-mail existe, e a troca de senha invalida sessões antigas via `User.sessionVersion`. Detalhes no [ADR 0004](docs/adr/0004-recuperacao-de-senha.md).
- **Caixinhas como contas e transferências reais.** Uma caixinha é uma conta do tipo `SAVINGS`, e guardar ou resgatar é uma `Entry` do tipo `TRANSFER` com origem e destino. O dinheiro muda de lugar sem virar despesa. Detalhes no [ADR 0005](docs/adr/0005-caixinhas-por-transferencia.md).
- **Recorrência gerada sob demanda, sem cron.** Ao abrir o app, `ensureRecurringEntries` cria os lançamentos vencidos das regras ativas, de forma idempotente, e avança a próxima data. Detalhes no [ADR 0006](docs/adr/0006-recorrencia-sob-demanda.md).
- **Insights por regras, sem modelo de linguagem.** As conclusões saem de SQL e funções puras com histórico mínimo, número visível e link para os lançamentos. Nenhum texto é inventado. Detalhes no [ADR 0007](docs/adr/0007-insights-por-regras.md).
- **Saúde financeira calculada na hora.** A nota de 0 a 100 soma seis componentes com peso definido, mostra a conta aberta de cada um e usa os lançamentos para reconstruir os saldos históricos, sem tabela de notas. Detalhes no [ADR 0008](docs/adr/0008-saude-financeira.md).
- **Deduplicação por `externalId` (FITID).** O identificador do banco é gravado em `externalId`, com unicidade por usuário. Reimportar o mesmo arquivo — ou um período sobreposto — não cria lançamentos duplicados.

## Como rodar localmente

Pré-requisitos:

- Node.js **20 ou superior**
- PostgreSQL (local, Docker ou um serviço gerenciado)

```bash
# 1. Instale as dependências
npm install

# 2. Crie o arquivo de ambiente
cp .env.example .env
```

No Windows (PowerShell), o comando equivalente é `Copy-Item .env.example .env`.

Edite o `.env` com a sua `DATABASE_URL` e um `AUTH_SECRET` de pelo menos 32 caracteres (por exemplo, `openssl rand -base64 32`). Crie um banco vazio antes do próximo passo.

```bash
# 3. Crie um banco vazio e aplique as migrations
npx prisma migrate dev

# 4. Popule o banco com os dados de demonstração
npm run db:seed

# 5. Suba a aplicação
npm run dev
```

Acesse <http://localhost:3000> e entre com `demo@meubolso.app` / `demo1234`.

O `npx prisma migrate dev` aplica todas as migrations pendentes, incluindo a `0002_password_reset`, que cria a tabela `PasswordResetToken` e a coluna `User.sessionVersion`. Em um banco que já existe, configure a `DATABASE_URL` e rode `npx prisma migrate deploy` para aplicar as migrations sem recriar o banco.

Se não quiser instalar PostgreSQL, o [Neon](https://neon.tech/) oferece um plano gratuito. Use a connection string fornecida pelo serviço, com `sslmode=require`.

### Envio de e-mails

O envio usa o [Resend](https://resend.com/) por HTTP, em `src/lib/mail.ts`. Para ativar:

1. Crie uma conta no Resend e gere uma API key em **API Keys**.
2. Verifique um domínio em **Domains** ou, para testes, use o domínio `onboarding@resend.dev` no `MAIL_FROM`.
3. Defina `RESEND_API_KEY`, `MAIL_FROM` e `APP_URL` no `.env` local ou nas variáveis de ambiente da Vercel.

Sem `RESEND_API_KEY`, o e-mail é impresso no console do servidor, o que permite testar a recuperação de senha sem enviar nada de verdade. Nunca faça commit da chave: o `.env` fica fora do repositório e o `.env.example` mostra apenas os nomes das variáveis. Em produção, `APP_URL` deve ser a URL pública da aplicação, para que os links enviados por e-mail apontem para o lugar certo.

## Deploy na Vercel

O repositório já está pronto para deploy. O passo a passo usado é:

1. Crie um banco PostgreSQL no [Neon](https://neon.tech/) e copie a connection string (com `sslmode=require`).
2. No seu computador, aponte `DATABASE_URL` para o banco do Neon e aplique as migrations (incluindo a `0002_password_reset`):
   ```bash
   npx prisma migrate deploy
   ```
   Se quiser a conta de demonstração publicamente, rode também `npm run db:seed`.
3. Importe o repositório na [Vercel](https://vercel.com/new). O framework Next.js é detectado automaticamente.
4. Em **Settings → Environment Variables**, configure:
   - `DATABASE_URL`: a connection string do Neon.
   - `AUTH_SECRET`: uma string aleatória de 32+ caracteres (`openssl rand -base64 32`).
   - `RESEND_API_KEY` (opcional): a API key do Resend. Sem ela, os e-mails são impressos no console.
   - `MAIL_FROM`: o remetente dos e-mails, por exemplo `Meu Bolso <nao-responda@meubolso.app>`.
   - `APP_URL`: a URL pública da aplicação na Vercel, usada nos links enviados por e-mail.
5. Faça o deploy. O script `postinstall` executa `prisma generate`, então o build padrão da Vercel funciona sem comando extra.
6. Troque o placeholder da seção [Demo](#demo) pela URL gerada.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Sobe o servidor de desenvolvimento. |
| `npm run build` | Compila a aplicação para produção. |
| `npm start` | Inicia a build de produção. |
| `npm run lint` | Executa o ESLint. |
| `npm run typecheck` | Verifica os tipos com `tsc --noEmit`. |
| `npm test` | Roda os testes unitários com Vitest. |
| `npm run test:e2e` | Roda os testes de ponta a ponta com Playwright. |
| `npm run db:generate` | Gera o Prisma Client. |
| `npm run db:push` | Sincroniza o schema com o banco sem criar migration. |
| `npm run db:migrate` | Cria e aplica uma migration de desenvolvimento. |
| `npm run db:seed` | Popula o banco com dados de demonstração. |
| `npm run db:studio` | Abre o Prisma Studio. |

## Testes

Os testes unitários cobrem os parsers de OFX e CSV, as funções de dinheiro (conversão e formatação em centavos), a categorização por regras, o calendário das recorrências, as transferências entre contas, as regras de insights e o cálculo da nota de saúde. São 129 testes em 10 arquivos:

```bash
npm test
```

Os testes de ponta a ponta rodam no Chromium via Playwright e exercitam login, logout e importação. Eles precisam da aplicação em execução e de um banco PostgreSQL criado e populado com `npm run db:seed`:

```bash
npx playwright install chromium   # apenas na primeira vez
npm run test:e2e
```

O Playwright não sobe a aplicação automaticamente (veja o comentário em `playwright.config.ts`). Rode `npm run dev` em outro terminal antes dos testes. Para apontar para outra URL, defina `PLAYWRIGHT_BASE_URL`.

## Estrutura de pastas

```text
meu-bolso/
├── prisma/
│   ├── schema.prisma      # modelos User, Account, Category, Entry, Rule, Budget, RecurringRule
│   ├── migrations/        # histórico de migrations
│   └── seed.ts            # conta e dados de demonstração
├── src/
│   ├── app/               # rotas do App Router (auth, dashboard, finanças, insights, saúde, etc.)
│   ├── components/        # componentes de interface reutilizáveis
│   ├── lib/               # parsers, dinheiro, recorrência, transferências, insights e saúde
│   └── server/            # sessão, autenticação e acesso a dados
├── tests/                 # testes unitários de parsers e utilitários (Vitest)
├── e2e/                   # testes de ponta a ponta (Playwright)
├── docs/
│   ├── adr/               # decisões de arquitetura
│   └── screenshots/       # imagens usadas neste README
├── .github/workflows/     # integração contínua
├── .env.example
└── package.json
```

## Próximos passos

Itens planejados, sem prazo definido:

- **Open Finance:** importação automática via agregadores, no lugar do upload manual de arquivos.
- **Multiusuário:** contas compartilhadas com papéis e permissões.
- **PWA offline:** registrar lançamentos sem conexão e sincronizar depois.
- **Metas:** objetivos financeiros por categoria e por período, além do orçamento mensal.

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE).

© 2026 João Vitor Arão Santos — [github.com/codebyjv](https://github.com/codebyjv)
