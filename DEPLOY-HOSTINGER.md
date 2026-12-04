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
porque vêm do `.env.example`):

| Nome | Valor |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key do Supabase |
| `NEXT_PUBLIC_SITE_URL` | o endereço do site com https, sem barra no final. Ex.: `https://sussumo.com.br` |

As três são lidas **durante o build**. Se trocar alguma depois, use
**Deployments > Redeploy > Environment Variables > Save and redeploy**; só
salvar não basta.

A chave anon pode ficar pública: quem protege os dados são as regras de
segurança (RLS) do banco. Nunca coloque aqui a chave `service_role`.

Clique em **Deploy**. O primeiro build leva alguns minutos. Daí em diante, cada
push na `main` publica de novo sozinho.

## 4. Ajustes no Supabase

Sem isso, o login funciona mas os links de e-mail apontam para o lugar errado.

1. **Authentication > URL Configuration**
   - **Site URL**: o domínio do site, ex. `https://sussumo.com.br`
   - **Redirect URLs**: adicione `https://sussumo.com.br/**`
     (mantenha `http://localhost:3000/**` se for testar no computador).
2. **Authentication > Emails**: troque o link dos modelos
   - **Confirm signup**:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/area-do-aluno`
   - **Reset password**:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/redefinir-senha`
3. **SQL Editor**: rode uma vez o arquivo
   `supabase/migrations/20261204120000_profiles.sql`.
4. O envio de e-mails padrão do Supabase tem limite baixo de mensagens por
   hora. Para o site no ar, configure um SMTP próprio em
   **Authentication > Emails > SMTP Settings** (pode ser o e-mail da própria
   Hostinger).

## 5. Conferir

1. Abra o domínio: deve aparecer a tela **Entrar**.
2. Crie uma conta em **Criar conta** e confirme pelo e-mail recebido.
3. Entre e veja a **Área do aluno**.
4. Teste **Esqueci minha senha**.

## Se der erro

- **`GLIBC_2.29 not found` ou `Failed to load next.config.ts`**: o deploy
  pegou uma versão antiga do repositório. Confira se a `main` tem o
  `next.config.mjs` e use **Redeploy**.
- **"Failed to build the application"**: abra o log em **Deployments** e use
  **View analysis**. As causas mais comuns são versão do Node 18 ou variável
  de ambiente faltando.
- **Tela com erro "Supabase não configurado"**: faltou alguma variável do
  passo 3. Preencha e use **Save and redeploy**.
- **Link do e-mail leva para `localhost`**: falta `NEXT_PUBLIC_SITE_URL` ou a
  **Site URL** do Supabase está errada.
- **Erro 403 depois de publicar de novo**: faça outro **Redeploy**; a Hostinger
  recria o `.htaccess`. Não edite esse arquivo à mão.
- O app "dorme" sem visitas e acorda na próxima, então o primeiro acesso pode
  demorar alguns segundos.
