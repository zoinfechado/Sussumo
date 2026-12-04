# Sussumo

Sistema de acesso do site de cursos e certificados Sussumo, com autenticação do
Supabase. Não há cadastro público: só a administração cria as contas dos alunos.

Feito com Next.js 16 (App Router) e `@supabase/ssr`. A sessão fica em cookies e
é renovada pelo `src/proxy.ts` a cada requisição.

## Telas

| Caminho | Quem vê | O que faz |
| --- | --- | --- |
| `/` | todos | Página inicial com os cursos publicados |
| `/verificar` | todos | Confere se um código de certificado é válido |
| `/certificado/SSM-XXXX-XXXX` | todos | Certificado para imprimir ou salvar em PDF |
| `/entrar` | todos | Entrada com e-mail e senha |
| `/area-do-aluno` | aluno | Cursos matriculados, progresso e certificados |
| `/cursos/[id]` | aluno matriculado | Aulas do curso, progresso e botão para gerar certificado |
| `/admin` | admin | Cria contas de alunos |
| `/admin/cursos` | admin | Cria cursos |
| `/admin/cursos/[id]` | admin | Edita o curso, as aulas, as matrículas e os certificados |

Tipos de aula: vídeo (link do YouTube ou Vimeo, ou arquivo enviado), PDF,
texto e arquivo para baixar. Os arquivos ficam no Storage do Supabase, no
bucket privado `materiais`, e o aluno recebe links temporários.

O certificado só pode ser gerado com todas as aulas concluídas. Ele guarda uma
cópia do nome do aluno, do curso e da carga horária do dia da emissão. O admin
pode cancelar e reativar certificados; a verificação mostra o estado atual.

Por enquanto não há troca de senha nem e-mails. Se o aluno esquecer a senha, o
administrador troca em Supabase > Authentication > Users.

## Como rodar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Copie `.env.example` para `.env.local` e preencha a URL, a chave anon e a
   chave service_role (Project Settings > API).
3. No SQL Editor do Supabase, rode na ordem os arquivos de
   `supabase/migrations/` (o de cursos cria as tabelas e o bucket `materiais`;
   o de permissões libera as tabelas para a API, o que projetos novos do
   Supabase não fazem sozinhos).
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
   insert into public.profiles (id, full_name, role)
   select id, 'Seu Nome Completo', 'admin' from auth.users
   where lower(email) = lower('voce@exemplo.com')
   on conflict (id) do update set role = 'admin', full_name = excluded.full_name;
   ```

3. Entre no site com essa conta. Os links **Cursos** e **Alunos** aparecem no topo.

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
  lib/courses.ts            leitura de cursos, aulas e certificados
  lib/course-actions.ts     Server Actions de cursos, aulas, matrículas e certificados
  lib/auth-messages.ts      mensagens de erro em português
  components/               moldura das telas de acesso e campos
  app/                      páginas
public/brand/               logo, símbolo e nome Sussumo
supabase/migrations/        perfis, admin, cursos, certificados, capas e questionários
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
