# Sussumo

Sistema de acesso do site de cursos e certificados Sussumo, com autenticação do
Supabase. Não há cadastro público: só a administração cria as contas dos alunos.

Feito com Next.js 16 (App Router) e `@supabase/ssr`. A sessão fica em cookies e
é renovada pelo `src/proxy.ts` a cada requisição.

## Telas

| Caminho | O que faz |
| --- | --- |
| `/entrar` | Entrada com e-mail e senha |
| `/area-do-aluno` | Cursos, certificados e dados da conta |
| `/admin` | Só para administradores: cria contas e lista as existentes |

Regras de acesso: quem não entrou é levado para `/entrar` ao abrir uma página
protegida e volta para ela depois de entrar. `/admin` confere o papel
`admin` na tabela `profiles` e manda os demais para a área do aluno.

Por enquanto não há troca de senha nem e-mails. Se o aluno esquecer a senha, o
administrador troca em Supabase > Authentication > Users.

## Como rodar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Copie `.env.example` para `.env.local` e preencha a URL, a chave anon e a
   chave service_role (Project Settings > API).
3. No SQL Editor do Supabase, rode na ordem os arquivos de
   `supabase/migrations/`.
4. Em Authentication > Sign In / Providers, desligue **Allow new users to sign
   up**. Sem isso, qualquer pessoa com a chave anon consegue criar conta pela
   API, mesmo sem tela de cadastro.
5. Crie o primeiro administrador (veja abaixo).
6. Instale e rode:

   ```bash
   npm install
   npm run dev
   ```

### Primeiro administrador

1. Em Authentication > Users, clique em **Add user > Create new user**, informe
   e-mail e senha e marque **Auto Confirm User**.
2. No SQL Editor, rode trocando o e-mail e o nome:

   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Seu Nome Completo'
   where id = (select id from auth.users where email = 'voce@exemplo.com');
   ```

3. Entre no site com essa conta. O link **Administração** aparece no topo.

## Publicar

O site vai para a Hostinger. O passo a passo está em
[DEPLOY-HOSTINGER.md](DEPLOY-HOSTINGER.md).

## Estrutura

```
src/
  proxy.ts                  renova a sessão e protege as rotas
  lib/supabase/             clientes do Supabase (servidor e proxy)
  lib/auth-actions.ts       Server Actions: entrar e sair
  lib/admin-actions.ts      Server Action: criar conta (só admin)
  lib/session.ts            usuário logado e papel
  lib/auth-messages.ts      mensagens de erro em português
  components/               moldura das telas de acesso e campos
  app/                      páginas
public/brand/               logo, símbolo e nome Sussumo
supabase/migrations/        tabela de perfis e papel de admin
```

## Identidade visual

Cores tiradas da logo, definidas em `src/app/globals.css`:

| Nome | Cor | Uso |
| --- | --- | --- |
| `--shu` | `#B5333A` | vermelho do arco e do nome; botões principais |
| `--sumi` | `#2E2C2D` | tinta do kanji; texto |
| `--kiri` | `#F6F6F5` | cinza do fundo da logo; fundos |
| `--kinu` | `#FFFFFF` | branco do círculo; superfícies |
| `--ishi` | `#67636A` | texto secundário |

Tipografia: Red Hat Display nos títulos e Red Hat Text no corpo, de traço
geométrico e arredondado como o nome SUSSUMO na logo.
