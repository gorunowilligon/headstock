# Headstock API

Backend REST do Headstock: Node.js + Express 5 em JavaScript (RNF01), PostgreSQL via Prisma (RNF02), senhas com bcrypt (RNF03), comunicação somente por JSON (RNF05), deploy na Vercel (RNF09) e documentação Swagger gerada automaticamente (RNF11).

## Como rodar localmente

Requisitos: Node.js 20.6 ou superior e um PostgreSQL. O `docker-compose.yml` sobe um PostgreSQL local.

```bash
cd backend
cp .env.example .env              # ajuste DATABASE_URL e JWT_SECRET
docker compose up -d              # opcional: PostgreSQL local
npm install                       # também roda "prisma generate"
npx prisma migrate dev --name init
npm run db:seed                   # dados de exemplo
npm run dev
```

Use **npm** nesta pasta. O frontend usa pnpm com um `pnpm-workspace.yaml` na raiz, que não inclui o backend.

- API: http://localhost:3333
- Documentação interativa: http://localhost:3333/docs
- Especificação OpenAPI: http://localhost:3333/openapi.json

Usuários do seed (senha `headstock123`): `marcos@email.com` (u1), `lucas@email.com`, `ana@email.com`, `renato@email.com` e o administrador `admin@headstock.dev`.

## Estrutura

```
prisma/schema.prisma   modelo relacional derivado do diagrama de classes
prisma/seed.js         dados iniciais
src/app.js             app Express (CORS, JSON, rotas, docs, erros)
src/regras.js          constantes das regras de negócio (RN01–RN08, RN11, RNF10)
src/http/rota.js       registro de rotas: autenticação + validação Zod + documentação
src/http/serializar.js formato JSON das respostas (mesmos nomes de lib/models.ts)
src/rotas/*.js         endpoints por recurso
src/services/*.js      frete e pagamento (sandbox), reputação, prazos de pedidos
api/index.js           entrada da função serverless na Vercel
```

## Do diagrama para o banco

| Classe do diagrama | Tabela | Observações |
|---|---|---|
| Usuario, UsuarioComum, Administrador | `Usuario` | Herança em tabela única com a coluna `tipo` (`comum` ou `administrador`) |
| Anuncio | `Anuncio` | `status`: ativo, pausado, vendido ou removido |
| FotoAnuncio | `FotoAnuncio` | Composição 3..* validada na API; a imagem fica no próprio banco (bytea) |
| Instrumento | `Instrumento` | Cada anúncio guarda sua própria cópia (1:1) |
| CatalogoMestre | `Instrumento` com `noCatalogo = true` | O catálogo mestre não tem tabela própria: são os registros de `Instrumento` marcados com `noCatalogo` |
| Pedido | `Pedido` | Datas de pagamento, envio, entrega e conclusão, usadas nos prazos das RN02, RN03 e RN04 |
| Disputa | campos de `Pedido` | A disputa não tem tabela própria: fica em `motivoDisputa`, `resolucaoDisputa` e `statusPedido = em_disputa` |
| Oferta | `Oferta` | Proposta de preço (RF07); pendentes expiram em 24h (RN06) e aceitas, 24h após o aceite (RN11) |
| Avaliacao | `Avaliacao` | No máximo 2 por pedido (vendedor e produto) |
| Mensagem | `Mensagem` | Mais destinatário e anúncio, necessários para montar as conversas |
| Denuncia | `Denuncia` | Alvo: anúncio, usuário ou mensagem; `idAdministrador` registra quem analisou |
| associação "favorita" | `Favorito` | Tabela de junção |

## Requisitos e endpoints

| Requisito | Endpoint |
|---|---|
| RF01 cadastro e recuperação de senha | `POST /auth/cadastro`, `/auth/recuperar-senha`, `/auth/redefinir-senha` |
| RF02 anúncio com no mínimo 3 fotos | `POST /fotos` (upload) e depois `POST /anuncios` com os `idFoto` |
| RF03 preenchimento manual | `POST /anuncios` com `instrumento` no lugar de `idInstrumentoCatalogo` |
| RF04 excluir, pausar e editar | `DELETE /anuncios/{id}`, `POST /anuncios/{id}/pausar` e `/reativar`, `PATCH /anuncios/{id}` (inclusive o campo `instrumento`, com as especificações) |
| RF05 busca com filtros | `GET /anuncios?q=&marca=&categoria=&tipoCaptacao=&condicao=&precoMin=&precoMax=&localizacao=&ordenar=` (marca, categoria, tipoCaptacao e condicao aceitam vários valores separados por vírgula) |
| RF06 login e logout | `POST /auth/login`; o logout apaga o token no navegador |
| RF07 propostas de preço | `POST /ofertas`, `GET /ofertas`, `POST /ofertas/{id}/aceitar`, `/recusar` e `/contraproposta`; a proposta aceita vale 24h e é usada em `POST /pedidos` (`idOferta`) |
| RF08 checkout e frete | `POST /frete/cotacao`, `POST /pedidos` |
| RF09 chat | `POST /mensagens`, `GET /mensagens/conversas`, `GET /mensagens?com=` |
| RF10 avaliações | `POST /pedidos/{id}/avaliacoes`, `GET /usuarios/{id}/avaliacoes` |
| RF11 favoritos | `GET /favoritos`, `PUT` e `DELETE /favoritos/{idAnuncio}` |
| RF12 denúncias | `POST /denuncias` |
| RF13 catálogo mestre | `POST`, `PATCH` e `DELETE /instrumentos` (admin) |
| RF14 remoção e banimento | `POST /admin/anuncios/{id}/remover`, `POST /admin/usuarios/{id}/banimento` |
| RF15 disputas | `GET /admin/disputas`, `POST /admin/pedidos/{id}/resolucao` |
| RF16 suspensão automática | Recalculada a cada avaliação do vendedor; bloqueia `POST /anuncios` (RN07) |
| RN01 taxa de 7% | Calculada no checkout (`taxaPlataforma`, `valorRepasseVendedor`) |
| RN02 liberação em 48h | Pedido `entregue` passa a `concluido` 48h após a entrega |
| RN03 rastreio em 3 dias úteis | `prazoRastreio` e `rastreioAtrasado` no pedido; `POST /pedidos/{id}/rastreio` |
| RN04 disputa em até 48h | `POST /pedidos/{id}/disputa` recusa pedidos fora do prazo |
| RN06 e RN11 validade das propostas | Pendentes expiram 24h após o envio; aceitas, 24h após o aceite |
| RN07 suspensão abaixo de 2 estrelas | Implementada pelo RF16 |
| RN08 fotos de até 5 MB | Multer limita o tamanho de cada imagem |
| RN09 recibo da taxa | `GET /pedidos/{id}/recibo` |
| RN10 login obrigatório | Middleware `autenticar` (401 sem token) |
| RNF06 HTTPS | Redireciona para HTTPS em produção; a Vercel fornece o certificado |
| RNF10 10 logins por minuto | `express-rate-limit` em login e recuperação de senha |
| RNF12 redimensionamento no servidor | O sharp redimensiona para no máximo 1200 px no maior lado (JPEG) |

Fluxo de um pedido: `pago` → `enviado` (rastreio) → `entregue` (confirmação do comprador) → `concluido` (após 48h). A partir de `entregue`, o comprador pode abrir disputa (`em_disputa`). O administrador resolve com `cancelado`, `devolucao_autorizada`, `reembolsado` ou `concluido`.

## Decisões e limitações

- **RF07 (propostas de preço)**: a classe `Oferta` (valor, status, expiraEm, comprador, autor, anúncio) está no diagrama de classes e no banco. O vendedor pode desativar propostas no anúncio (`aceitaPropostas`, RN05).
- **Disputa e catálogo mestre**: as classes `Disputa` e `CatalogoMestre` do diagrama de classes não têm tabela própria (ver "Do diagrama para o banco").
- **Pagamento, Pix e frete** funcionam em sandbox, como permite a seção 2.4. Para integrar de verdade, troque `src/services/pagamento.js` e `src/services/frete.js`.
- **E-mail** (recuperação de senha, recibo) é simulado: fora de produção, o token volta na resposta.

## Deploy na Vercel

1. Crie um projeto na Vercel apontando para este repositório com **Root Directory = `backend`**.
2. Defina as variáveis `DATABASE_URL` (PostgreSQL no Supabase, com pooling, porta 6543 — RNF02), `JWT_SECRET`, `PUBLIC_URL` e `CORS_ORIGINS` (a URL do frontend).
3. O banco do Supabase foi criado pelos scripts de `backend/sql/` (veja abaixo), então o build da Vercel só gera o cliente Prisma (`vercel-build` = `prisma generate`) e **não** roda migrações: `prisma migrate deploy` falharia, pois as tabelas já existem.

### Banco de dados

Todas as chaves primárias são **números inteiros auto-incrementados** (`idUsuario`, `idAnuncio`...). Só `Pedido.idTransacao` é texto (código do gateway de pagamento).

- **Desenvolvimento local:** `npm run db:migrate` cria as tabelas a partir de `prisma/schema.prisma`.
- **Supabase (produção):** rode os scripts de `backend/sql/` no SQL Editor, nesta ordem: `01-estrutura`, `02-usuarios`, `03-instrumentos`, `03b-ids-numericos`, `03c-ids-numericos-restante`. Os dois últimos convertem os ids de texto para número; o resultado é igual ao do schema atual.
- Se um dia quiser usar `prisma migrate` nesse mesmo banco, registre a migração inicial como já aplicada: `npx prisma migrate resolve --applied 20261113190000_init`.

Limitações da Vercel:

- Cada requisição aceita no máximo 4,5 MB. Fotos de até 5 MB passam no servidor local, mas na Vercel precisam ser enviadas reduzidas (o frontend já redimensiona antes do upload).
- O limite de login (RNF10) é mantido na memória de cada instância. Para um limite global, use um store compartilhado, como o Upstash Redis.
