# ADR 0002 — Sessão em cookie assinado em vez de JWT no localStorage

## Contexto

O Meu Bolso é uma aplicação Next.js com App Router. As páginas são renderizadas no servidor e as mutações passam por Server Actions. A autenticação precisa funcionar tanto na renderização inicial quanto nas ações, sem duplicar lógica no cliente. A alternativa comum é guardar um JWT no `localStorage` e enviá-lo no header `Authorization`. Isso expõe o token a qualquer script executado na página, inclusive de terceiros, e obriga cada chamada a montar o header. Também não há como o servidor ler o token durante a renderização inicial sem acesso ao `localStorage`.

## Decisão

Emitir uma sessão assinada com `jose` e gravá-la em um cookie `httpOnly`, `SameSite=Lax` e `Secure` em produção. O payload contém apenas o identificador do usuário e uma data de expiração. O servidor verifica a assinatura e a validade a cada requisição, antes de qualquer consulta a dados do usuário. As senhas são armazenadas como hash com `bcryptjs`, nunca em texto puro. O logout apaga o cookie. Não há tabela de sessões: o estado fica no token assinado.

## Consequências

O token deixa de ser legível por JavaScript, reduzindo o impacto de XSS. Como o cookie é enviado automaticamente, as Server Actions e os Server Components conseguem autenticar sem código extra no cliente. `SameSite=Lax` mitiga CSRF, e as ações continuam validando a sessão no servidor. A limitação é a revogação: sem uma tabela de sessões, não é possível invalidar um token específico antes do vencimento; o logout apaga o cookie do navegador, mas uma cópia roubada continuaria válida até expirar. Por isso o tempo de vida deve ser curto e o `AUTH_SECRET` precisa ser forte e rotacionável.

## Alternativas consideradas

- **JWT no `localStorage`:** fácil de implementar, mas exposto a XSS e indisponível para a renderização no servidor.
- **Sessões no banco:** permitem revogação imediata, porém exigem tabela, consulta por requisição e limpeza de registros expirados.
- **NextAuth/Auth.js:** resolve vários casos, mas traz mais superfície e configuração do que o necessário para login por e-mail e senha.
