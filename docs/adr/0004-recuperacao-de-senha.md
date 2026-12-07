# ADR 0004: Recuperação de senha por e-mail

## Status

Aceito.

## Contexto

O Meu Bolso usa login por e-mail e senha, com sessão em cookie assinado. Até aqui, quem esquecia a senha não tinha como recuperar o acesso: era preciso criar outra conta e perder os dados. A recuperação precisa funcionar sem revelar quais e-mails estão cadastrados, sem permitir que um link vazado seja reutilizado e sem exigir que o usuário tenha um provedor de e-mail próprio. Também é preciso invalidar sessões abertas antes da troca de senha, caso a senha antiga tenha sido comprometida.

## Decisão

Criar o fluxo em duas telas: `src/app/forgot-password` pede o e-mail e `src/app/reset-password` recebe o token pela URL e define a nova senha. As ações ficam em `src/server/actions/auth.ts`, como `requestPasswordResetAction` e `resetPasswordAction`.

Ao pedir a recuperação, o servidor gera um token aleatório de 32 bytes e grava na tabela `PasswordResetToken` apenas o hash SHA-256 do token, com data de expiração de 60 minutos. O token em texto puro só existe no link enviado por e-mail, então um vazamento do banco não permite montar links válidos. O token é de uso único: ao ser consumido, é marcado como usado e não pode ser reaproveitado.

A resposta da solicitação é sempre a mesma, exista ou não o e-mail informado, para evitar enumeração de contas. O envio fica em `src/lib/mail.ts`, que usa a API HTTP do Resend quando `RESEND_API_KEY` está definida e, sem a chave, imprime o e-mail no console do servidor.

Ao concluir a troca, `User.sessionVersion` é incrementado. Como a sessão assinada carrega essa versão, os cookies emitidos antes da troca deixam de valer, o que encerra sessões antigas mesmo que o cookie ainda não tenha expirado.

## Consequências

Quem esquece a senha volta a ter acesso sem depender de suporte manual, e o custo de infraestrutura é baixo: uma tabela pequena e um envio HTTP. O hash SHA-256 no banco reduz o impacto de um vazamento, e a expiração curta limita a janela de uso de um link interceptado. A resposta genérica protege contra a descoberta de e-mails cadastrados, mas também significa que a pessoa não recebe confirmação explícita de que o endereço existe: ela precisa checar a caixa de entrada.

A invalidação por `User.sessionVersion` resolve a revogação de sessões que o cookie assinado sozinho não permitia, ao custo de uma coluna extra e da checagem da versão no servidor. O fallback de console simplifica o desenvolvimento, mas exige atenção em produção: sem `RESEND_API_KEY`, `MAIL_FROM` e `APP_URL` configurados, nenhum e-mail sai de verdade. O token também depende de o usuário ter acesso à caixa de entrada, e o limite de 60 minutos pode ser curto para quem demora a abrir a mensagem.

## Alternativas consideradas

- **Perguntas de segurança:** fáceis de descobrir e ruins para a experiência, além de exigirem mais dados pessoais.
- **Token guardado em texto puro no banco:** simplifica a consulta, mas expõe links válidos se o banco vazar.
- **Token sem expiração:** reduz o atrito, porém mantém links antigos válidos por tempo indeterminado.
- **Envio por SMTP próprio:** exigiria credenciais e configuração de servidor de e-mail, enquanto o Resend resolve o envio com uma chamada HTTP.
