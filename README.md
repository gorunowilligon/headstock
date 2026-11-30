# Headstock

Marketplace C2C de instrumentos de cordas, amplificadores, pedais e acessórios.

| Pasta | Conteúdo |
|---|---|
| `/` (raiz) | Frontend em Next.js + React + Tailwind |
| `backend/` | API REST em JavaScript (Express) com banco relacional PostgreSQL via Prisma. Veja [backend/README.md](backend/README.md) |

O frontend conversa com o backend apenas pela API REST com JSON (RNF05). Anúncios, fotos, favoritos, usuários, propostas, mensagens, pedidos e denúncias ficam no banco de dados (RNF01, RNF02). O navegador guarda só o token de login.

## Como rodar localmente

1. Suba o banco e a API (detalhes em [backend/README.md](backend/README.md)):

   ```bash
   cd backend
   docker compose up -d          # PostgreSQL local
   cp .env.example .env
   npm install
   npm run db:migrate            # cria as tabelas
   npm run db:seed               # dados de exemplo (senha: headstock123)
   npm run dev                   # http://localhost:3333 (documentação em /docs)
   ```

2. Rode o frontend na raiz:

   ```bash
   cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:3333
   npm install
   npm run dev                   # http://localhost:3000
   ```

## Deploy na Vercel

São dois projetos na Vercel, ligados ao mesmo repositório:

| Projeto | Root Directory | Variáveis de ambiente |
|---|---|---|
| API | `backend` | `DATABASE_URL` (PostgreSQL no Supabase, RNF02), `JWT_SECRET`, `PUBLIC_URL`, `CORS_ORIGINS` |
| Frontend | `/` | `NEXT_PUBLIC_API_URL` (URL da API) |

O banco (Supabase) é criado pelos scripts SQL de `backend/sql/`, rodados no SQL Editor; o build da API só gera o cliente Prisma. A ordem dos scripts está em [backend/README.md](backend/README.md).

## Funcionalidades

- Cadastro, login e recuperação de senha (RF01, RF06)
- Publicação com no mínimo 3 fotos de até 5 MB, redimensionadas no servidor, a partir do catálogo mestre ou com preenchimento manual das especificações por categoria (RF02, RF03, RN08, RNF12)
- Edição, pausa e exclusão de anúncios (RF04)
- Busca com filtros de categoria, marca, captação, condição, preço e localização (RF05)
- Propostas de preço com aceite, recusa e contraproposta, válidas por 24h (RF07, RN05, RN06, RN11)
- Checkout com cotação de frete e pagamento por Pix ou cartão em sandbox (RF08, RN01)
- Chat entre comprador e vendedor (RF09)
- Acompanhamento de pedidos: rastreio, confirmação de entrega, disputa, avaliações e recibo (RF10, RN02, RN03, RN04, RN09)
- Favoritos (RF11) e denúncias (RF12)
- Painel administrativo: catálogo mestre, remoção de anúncios, banimento e disputas (RF13, RF14, RF15)
- Suspensão automática da criação de anúncios para vendedores com média abaixo de 2 estrelas (RF16, RN07)
- Login obrigatório para tudo que não seja navegar, ver anúncios e buscar (RN10)

## Casos de uso da entrega de atividades e sequência

Responsável por cada caso de uso desta entrega (diagrama de atividades, diagrama de sequência e implementação conforme os diagramas):

| Caso de uso | Requisito | Responsável |
|---|---|---|
| UC07 Excluir anúncio | RF04 | Arielle Letízia Bertoli |
| UC08 Buscar anúncios com filtros | RF05 | Nathan Santana Schunk |
| UC14 Favoritar anúncio | RF11 | Guilherme de Oliveira de Souza |

## Uso de ferramentas de IA

Declaramos o uso das seguintes ferramentas de inteligência artificial no desenvolvimento:

- **v0 (Vercel):** gerou a estrutura inicial do frontend (layout das telas e componentes visuais), no commit `d042061` ("initial headstock SPA generated via v0"). Depois disso, o código foi reorganizado pela equipe para seguir o diagrama de classes e integrado ao backend.
- **Claude Code (Anthropic):** usado como assistente de programação na criação do backend (Express, Prisma e PostgreSQL), na edição de anúncios com validação de fotos, nos scripts SQL do Supabase, na integração do frontend com a API (propostas de preço, chat, checkout e pedidos), em correções do frontend e no painel administrativo. Os commits com a linha `Co-Authored-By: Claude` na mensagem registram a participação do Claude. O plano e a especificação do painel administrativo, em `docs/superpowers/`, foram escritos para execução por agentes de IA.
- **Claude (Anthropic), na reentrega de 30/11/2026:** usado para comparar a entrega com a correção do professor e para preparar as correções do documento de escopo, dos diagramas, do diagrama de classes e do código (volta de RF04 e RF05 à versão dos diagramas e correção dos números de requisito nos comentários).
