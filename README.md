# Sussumo

Sistema de acesso do site de cursos e certificados Sussumo: cadastro, entrada,
recuperação de senha e área do aluno protegida, com autenticação do Supabase.

Feito com Next.js 16 (App Router) e `@supabase/ssr`. A sessão fica em cookies e
é renovada pelo `src/proxy.ts` a cada requisição.

## Telas

| Caminho | O que faz |
| --- | --- |
| `/entrar` | Entrada com e-mail e senha |
| `/cadastro` | Criação de conta (nome completo, e-mail, senha) |
| `/cadastro/confirme` | Aviso para confirmar o e-mail |
| `/recuperar-senha` | Pede o link para criar nova senha |
| `/redefinir-senha` | Define a nova senha (exige sessão) |
| `/area-do-aluno` | Área protegida com cursos, certificados e dados da conta |
| `/auth/confirm` | Recebe os links enviados por e-mail |

Regras de acesso (em `src/lib/supabase/proxy.ts`): quem não entrou é levado para
`/entrar` ao abrir uma página protegida e volta para ela depois de entrar; quem
já entrou não vê mais as telas de entrada e cadastro.

## Como rodar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Copie `.env.example` para `.env.local` e preencha a URL e a chave anon
   (Project Settings > API).
3. Rode a migração `supabase/migrations/20261204120000_profiles.sql` no SQL
   Editor do Supabase (ou `supabase db push` com a CLI). Ela cria a tabela
   `profiles`, com o nome que sai nos certificados, e o gatilho que a preenche
   no cadastro.
4. Em Authentication > URL Configuration, coloque a URL do site em **Site URL**
   e adicione `http://localhost:3000/**` (e o domínio de produção) em
   **Redirect URLs**.
5. Ajuste os modelos de e-mail (Authentication > Emails) para usar o link do
   próprio site, que funciona mesmo se o aluno abrir o e-mail em outro
   navegador:
   - **Confirm signup**:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/area-do-aluno`
   - **Reset password**:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/redefinir-senha`

   Os modelos padrão do Supabase também funcionam, desde que o link seja aberto
   no mesmo navegador em que o aluno se cadastrou.
6. Instale e rode:

   ```bash
   npm install
   npm run dev
   ```

## Publicar

O site vai para a Hostinger. O passo a passo está em
[DEPLOY-HOSTINGER.md](DEPLOY-HOSTINGER.md).

## Estrutura

```
src/
  proxy.ts                  renova a sessão e protege as rotas
  lib/supabase/             clientes do Supabase (servidor e proxy)
  lib/auth-actions.ts       Server Actions: entrar, cadastrar, sair, senha
  lib/auth-messages.ts      mensagens de erro em português
  components/               moldura das telas de acesso e campos
  app/                      páginas
public/brand/               logo, símbolo e nome Sussumo
supabase/migrations/        tabela de perfis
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
