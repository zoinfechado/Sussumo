# Publicar na Hostinger

O projeto roda como **Web App Node.js** da Hostinger, que já reconhece Next.js.
Funciona nos planos de hospedagem Web (Business) e Cloud. Em VPS também
funciona, mas a configuração é manual e não segue este guia.

Tudo o que está aqui foi conferido na documentação da Hostinger em dezembro de
2026. Os nomes dos campos podem mudar um pouco no painel.

## Antes de começar

Tenha em mãos, do painel do Supabase (Project Settings > API):

- **Project URL**, algo como `https://abcdxyz.supabase.co`
- **anon public key** (ou a nova *publishable key*, que também funciona)

## 1. Criar o app no hPanel

1. Entre no hPanel e vá em **Websites > Add Website**.
2. Escolha **Node.js Apps** (opção "Push your code, we host it").
3. Clique em **Connect with GitHub**, autorize e escolha o repositório
   `zoinfechado/Sussumo`, branch `main`.
   - Sem GitHub, dá para usar **Upload your files** com um `.zip` do projeto
     sem as pastas `node_modules`, `.next` e `.git`.
4. Escolha o domínio do site.

## 2. Configurações de build

A Hostinger detecta quase tudo sozinha. Confira se ficou assim:

| Campo | Valor |
| --- | --- |
| Framework / Application type | **Next.js** |
| Node.js version | **22** (ou 20 ou 24; nunca 18) |
| Root directory | `/` |
| Package manager | **npm** |
| Build command / Build script | `build` |
| Output directory | `.next` |

Não precisa mexer no `next.config.mjs`: a Hostinger ativa o modo `standalone`
sozinha. O script `postbuild` do projeto copia a logo e os arquivos de estilo
para dentro do servidor gerado.

O sistema dos servidores da Hostinger é antigo demais para o compilador nativo
do Next.js (erro `GLIBC_2.29 not found`). Por isso o projeto já vem preparado
para esse caso: o build usa `next build --webpack` com o compilador em
WebAssembly (`@next/swc-wasm-nodejs`), a configuração fica em `.mjs` e as
imagens não passam pelo otimizador. O build fica um pouco mais lento, mas
funciona. Não volte esses pontos ao padrão.

## 3. Variáveis de ambiente

Na mesma tela, em **Environment variables**, preencha (os nomes já aparecem,
porque vêm do `.env.example`). Todas estão no Supabase, em
**Project Settings > API**:

| Nome | Valor |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave `anon` `public` |
| `SUPABASE_SERVICE_ROLE_KEY` | chave `service_role` (é secreta) |

Se trocar alguma depois, use
**Deployments > Redeploy > Environment Variables > Save and redeploy**; só
salvar não basta.

A chave anon pode ficar pública: quem protege os dados são as regras de
segurança (RLS) do banco. A `service_role` não: ela só é usada no servidor
para a administração criar contas. Não mande essa chave por chat ou e-mail e
nunca a coloque numa variável que comece com `NEXT_PUBLIC_`.

Clique em **Deploy**. O primeiro build leva alguns minutos. Daí em diante, cada
push na `main` publica de novo sozinho.

## 4. Ajustes no Supabase

1. **SQL Editor**: rode, nesta ordem, os arquivos de `supabase/migrations/`:
   `20261204120000_profiles.sql`, `20261204140000_admin_role.sql`,
   `20261204160000_cursos.sql`, `20261204180000_permissoes_api.sql`,
   `20261204200000_capas.sql` e `20261204220000_questionarios.sql`. Cada
   arquivo roda uma vez só. O de cursos cria as tabelas de cursos e
   certificados e o bucket `materiais` no Storage; o de permissões libera
   essas tabelas para a API (projetos novos do Supabase não liberam
   sozinhos); o de capas cria o bucket público `capas`; o último cria os
   questionários.
2. **Authentication > Sign In / Providers**: desligue
   **Allow new users to sign up**. O site não tem tela de cadastro, mas sem
   isso alguém poderia criar conta direto pela API do Supabase.
3. **Primeiro administrador**:
   - Em **Authentication > Users**, clique em **Add user > Create new user**,
     informe seu e-mail e uma senha e marque **Auto Confirm User**.
   - No **SQL Editor**, rode trocando o e-mail e o nome:

     ```sql
     insert into public.profiles (id, full_name, role)
     select id, 'Seu Nome Completo', 'admin' from auth.users
     where lower(email) = lower('voce@exemplo.com')
     on conflict (id) do update set role = 'admin', full_name = excluded.full_name;
     ```

Por enquanto o site não envia e-mails, então não precisa configurar modelos
de e-mail nem SMTP.

Os arquivos das aulas (vídeos, PDFs) vão para o Storage do Supabase. No plano
gratuito cada arquivo pode ter até 50 MB e o total é 1 GB. Para vídeos longos,
prefira subir no YouTube como **Não listado** e colar o link na aula.

## 5. Conferir

1. Abra o domínio: deve aparecer a tela **Entrar**.
2. Entre com a conta de administrador. No topo aparecem **Cursos** e **Alunos**.
3. Em **Alunos**, crie uma conta de aluno de teste.
4. Em **Cursos**, crie um curso, adicione aulas, matricule o aluno de teste e
   marque **Publicado**.
5. Saia e entre com a conta do aluno: conclua as aulas e gere o certificado.
6. Confira o código do certificado em **Verificar certificado**, na página
   inicial.

## Se der erro

- **`GLIBC_2.29 not found` ou `Failed to load next.config.ts`**: o deploy
  pegou uma versão antiga do repositório. Confira se a `main` tem o
  `next.config.mjs` e use **Redeploy**.
- **"Failed to build the application"**: abra o log em **Deployments** e use
  **View analysis**. As causas mais comuns são versão do Node 18 ou variável
  de ambiente faltando.
- **Tela com erro "Supabase não configurado"**: faltou alguma variável do
  passo 3. Preencha e use **Save and redeploy**.
- **"Defina SUPABASE_SERVICE_ROLE_KEY" em Alunos ou Cursos**: falta a chave
  service_role no passo 3.
- **Os links Cursos e Alunos não aparecem**: o passo 4.3 não foi feito para essa
  conta, ou faltou rodar `20261204140000_admin_role.sql` ou
  `20261204180000_permissoes_api.sql`.
- **Erro 403 depois de publicar de novo**: faça outro **Redeploy**; a Hostinger
  recria o `.htaccess`. Não edite esse arquivo à mão.
- O app "dorme" sem visitas e acorda na próxima, então o primeiro acesso pode
  demorar alguns segundos.
