# Deploy na Vercel + Neon

## O que foi preparado

- `vercel.json` compila a interface Vite como site estático e encaminha `/api/*` para uma função serverless que executa o Express.

- A conexão `pg` reaproveita o pool entre invocações quentes e limita cada instância da função a uma conexão. Configure no Neon uma URL PostgreSQL com SSL; prefira a connection string com pooling fornecida pelo Neon.

- Os arquivos anexados são armazenados como `BYTEA` no Neon, e não em `/tmp` (que é efêmero na Vercel). O upload está limitado a 4 MB para caber nos limites de requisição da plataforma.

- A API exige autenticação Basic em produção e falha fechada se `CLINIC_ACCESS_PASSWORD` não estiver definida. O navegador solicitará as credenciais ao acessar chamadas protegidas; informe como usuário qualquer valor e como senha o valor configurado.

## Passos para publicar

1. Extraia este projeto e envie a pasta `Clinic-Manager` para um repositório Git (GitHub, GitLab ou Bitbucket).

1. Importe o repositório na Vercel, mantendo a raiz do projeto como **Root Directory**. O arquivo `vercel.json` define o build; use pnpm (o repositório contém `pnpm-lock.yaml`).

1. Crie um projeto PostgreSQL no Neon. No painel do Neon, copie a connection string **pooled** com SSL.

1. Em **Vercel → Project → Settings → Environment Variables**, defina `DATABASE_URL` com essa URL e `CLINIC_ACCESS_PASSWORD` com uma senha longa e aleatória. Aplique as variáveis a Production e Preview conforme desejado.

1. Antes do primeiro deploy funcional, execute as migrações contra o banco Neon. Em ambiente com pnpm instalado, na raiz do repositório:

   ```bash
   DATABASE_URL='postgresql://…' pnpm install --frozen-lockfile
   DATABASE_URL='postgresql://…' pnpm db:push
   ```

   `drizzle-kit push` cria/atualiza as tabelas declaradas no Drizzle. A alteração desta versão inclui `documents.file_data`; faça backup antes de aplicar em um banco com dados existentes.

1. Faça o deploy na Vercel. Após o deploy, confirme que `/api/healthz` responde após autenticação e teste cadastro/consulta de pacientes e upload de um arquivo pequeno.

## Importante sobre dados de saúde

O projeto original não tinha autenticação nem controle de acesso por usuário/papel. A proteção adicionada é uma senha Basic compartilhada — é um bloqueio inicial, não substitui autenticação individual, trilha de auditoria, política de backup, gestão de consentimento ou revisão de conformidade com a LGPD. Não coloque dados reais de pacientes em produção sem uma revisão apropriada. A senha compartilhada também deve ser trocada se for exposta. A Vercel não executa migrações automaticamente; mantenha o esquema atualizado antes de publicar alterações futuras.

## Desenvolvimento local

Copie `.env.example` para `.env`, preencha `DATABASE_URL` e `CLINIC_ACCESS_PASSWORD`, instale com `pnpm install` e rode o front-end conforme os scripts existentes. Para gerar o bundle da Vercel localmente, use `pnpm build:vercel`.

