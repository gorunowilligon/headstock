# Painel administrativo Implementation Plan

> **Status (2026-11-30): concluído por outro caminho — não executar este plano.**
> O painel foi implementado como view dentro de `app/page.tsx` + `components/admin/admin.tsx`
> (abordagem A da spec), não como rota `app/admin/` com `shell.tsx`, `aviso.tsx`, `lib/admin.ts` etc.
> Correspondência com as tarefas abaixo:
> - Tarefa 1 (tipos/regras): tipos em `lib/models.ts` (`StatusDenuncia`, `DenunciaAdmin`) e rótulos em `admin.tsx`.
> - Tarefa 2 (guarda de acesso): `telasComLogin` + view `admin` em `app/page.tsx`; usuário comum vê "Acesso restrito" e nenhuma chamada `/admin/*` sai.
> - Tarefas 3–5 (Denúncias, Disputas, Catálogo): feitas em `admin.tsx`, com confirmação em `Modal` nas ações destrutivas.
> - Tarefa 6 (link no cabeçalho): prop `ehAdmin` em `components/layout/header.tsx`.
> - Não feito: editor de `especificacoes` (chave/valor) no formulário do catálogo; atraso de 300 ms na busca (a busca filtra a lista já carregada).
> - Verificação manual no navegador: pendente (requer backend com banco).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar a rota `/admin` do frontend com três seções (Catálogo RF13, Denúncias/moderação RF14, Disputas RF15) usando os endpoints de administração que o backend já tem.

**Architecture:** Rota Next.js `app/admin/page.tsx` (client component) que faz a própria sessão com `useSessao()`, aplica a guarda de acesso e renderiza um shell com abas; cada aba é um componente em `components/admin/`. Toda chamada passa por `api()` de `lib/api.ts`. Regras puras (quais ações cabem a cada status de pedido, rótulos) ficam em `lib/admin.ts`.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind 4, `@base-ui/react` Button (`components/ui/button.tsx`), `lucide-react`, `Modal` de `components/common/modal.tsx`. Sem framework de testes no projeto.

**Spec:** `docs/superpowers/specs/2026-11-16-admin-panel-design.md` (aprovada). Requisitos em `Headstock_Especificacao_de_Requisitos` (RF13, RF14, RF15, RN04).

## Global Constraints

- RNF05: nenhuma chamada HTTP fora de `lib/api.ts` (`api<T>(caminho, { method, body, query })`; 204 devolve `undefined`).
- Todo texto visível em português (pt-BR), sem status HTTP nem códigos RF/RN para o usuário; erros via `mensagemDeErro(erro)`.
- Só `usuario.tipo === 'administrador'` vê o painel; a proteção real é `auth: 'admin'` no backend, não alterar o backend.
- Sem biblioteca nova. Sem métricas. Sem listar todos os anúncios/usuários (moderação parte das denúncias).
- Visual igual ao app: Tailwind, `Button` de `components/ui/button.tsx`, cor de destaque `red-600`, `rounded-xl border bg-white`.
- Ações destrutivas (remover anúncio, banir, estornar, cancelar venda, excluir instrumento) pedem confirmação e desabilitam o botão enquanto a chamada está em andamento.
- Verificação: `npx tsc --noEmit` na pasta `headstock` deve terminar sem erros (o build ignora erros de tipo, então este comando é o gate) e teste manual descrito em cada tarefa. Não commitar sem o usuário pedir.

## Review Focus

1. Usuário comum ou visitante abrindo `/admin`: vê "Acesso restrito" e **nenhuma** chamada `/admin/*` é disparada (Tarefa 2).
2. Sessão expira (401) com o painel aberto: volta ao login, sem tela quebrada (Tarefa 2).
3. Denúncia cujo anúncio ou usuário denunciado é `null` (apagado): sem atalho para a entidade ausente, sem erro (Tarefa 3).
4. Tentar banir um administrador: o backend responde 400; a mensagem aparece como aviso e a lista não muda (Tarefa 3).
5. Duplo clique em ação destrutiva ou em "Estornar": só uma chamada sai (Tarefas 3, 4, 5).
6. Listas vazias (nenhuma denúncia/disputa/resultado de busca): estado vazio com texto, não tabela em branco (Tarefas 3, 4, 5).

---

### Task 1: Tipos e regras puras do painel

**Files:**
- Create: `lib/admin.ts`

**Interfaces:**
- Produces (todos exportados de `lib/admin.ts`):
  - `type StatusDenuncia = 'aberta' | 'em_analise' | 'resolvida' | 'descartada'`
  - `interface DenunciaAdmin` com os campos de `serializarDenuncia` (`idDenuncia`, `motivo`, `descricaoTextual`, `status: StatusDenuncia`, `dataCriacao: string`, `resolucao: string | null`, `idAutor`, `idAdministrador: number | null`, `idAnuncio: number | null`, `idUsuarioDenunciado: number | null`, `idMensagem: number | null`) mais `autor: { idUsuario: number, nome: string }`, `anuncio: { idAnuncio: number, titulo: string, status: string } | null`, `usuarioDenunciado: { idUsuario: number, nome: string, banido: boolean } | null`, `mensagem: { idMensagem: number, conteudo: string, idRemetente: number } | null`
  - `rotuloStatusDenuncia: Record<StatusDenuncia, string>` ("Aberta", "Em análise", "Resolvida", "Descartada")
  - `type AcaoDisputa = 'cancelar_venda' | 'autorizar_devolucao' | 'estornar' | 'manter_venda'`
  - `rotuloAcaoDisputa: Record<AcaoDisputa, string>` ("Cancelar venda", "Autorizar devolução", "Estornar valor", "Manter venda")
  - `acoesDaDisputa(status: StatusPedido): AcaoDisputa[]` — espelha `ACOES` de `backend/src/rotas/admin.js`, restrito aos status que `GET /admin/disputas` devolve
  - `CATEGORIAS_CATALOGO: readonly string[]` = `['Guitarras', 'Baixos', 'Violões', 'Amplificadores', 'Pedais/Efeitos', 'Acessórios']` (valores reais de `categoria` no banco)

- [ ] **Step 1: Criar `lib/admin.ts`** com os exports acima. `acoesDaDisputa('em_disputa')` devolve as quatro ações na ordem `['autorizar_devolucao', 'estornar', 'cancelar_venda', 'manter_venda']`; `acoesDaDisputa('devolucao_autorizada')` devolve `['estornar']`; qualquer outro status devolve `[]`. Importar `StatusPedido` de `@/lib/models`.
- [ ] **Step 2: Verificar** — Run: `npx tsc --noEmit` — Expected: sem erros.

---

### Task 2: Rota `/admin` com guarda de acesso, shell e abas

**Files:**
- Create: `app/admin/layout.tsx` (só `metadata`: título "Headstock Admin", `robots: { index: false, follow: false }`; devolve `children`)
- Create: `app/admin/page.tsx` (`'use client'`; `export default function AdminPage()`)
- Create: `components/admin/shell.tsx`
- Create: `components/admin/aviso.tsx`
- Create: `components/admin/catalogo.tsx`, `components/admin/denuncias.tsx`, `components/admin/disputas.tsx` (nesta tarefa, só `export function X(props: PropsAba) { return <p>…</p> }` como esqueleto)

**Interfaces:**
- Consumes: `useSessao()` de `@/hooks/use-session` (`usuario`, `carregando`, `entrar`, `cadastrar`, `sair`); `AuthForm({ entrar, cadastrar, onSucesso, motivo })` de `@/components/auth/auth-form`.
- Produces:
  - `type Aviso = { tipo: 'erro' | 'sucesso', texto: string }` e `interface PropsAba { avisar: (tipo: Aviso['tipo'], texto: string) => void }` exportados de `components/admin/aviso.tsx`, junto com `function AvisoAdmin({ aviso }: { aviso: Aviso | null })` (faixa fixa no topo, `role="status"`, some sozinha após 5 s como em `app/page.tsx`; o timer fica em `AdminPage`).
  - `components/admin/shell.tsx`: `function AdminShell({ nome, aba, onAba, onSair, children })` com `type AbaAdmin = 'denuncias' | 'disputas' | 'catalogo'`; cabeçalho "headstock · Admin", abas na ordem Denúncias, Disputas, Catálogo (`role="tablist"`/`role="tab"`, `aria-selected`), link "Voltar ao site" (`<a href="/">`) e botão "Sair".

- [ ] **Step 1: Criar `layout.tsx`, `aviso.tsx` e os três esqueletos de aba.**
- [ ] **Step 2: Implementar `shell.tsx`** conforme Interfaces; responsivo (abas rolam na horizontal no celular).
- [ ] **Step 3: Implementar `AdminPage`** com `useSessao()` e este fluxo: `carregando` → "Carregando…"; sem `usuario` → `AuthForm` com `motivo="Entre com uma conta de administrador."` e `onSucesso` vazio (o hook já atualiza `usuario`); `usuario.tipo !== 'administrador'` → tela "Acesso restrito" (texto neutro, link "Voltar ao site", botão "Sair"); administrador → `AdminShell` com a aba escolhida (estado inicial `'denuncias'`). As abas só são montadas no ramo administrador, então nenhuma chamada `/admin/*` ocorre fora dele.
- [ ] **Step 4: Verificar** — Run: `npx tsc --noEmit` — Expected: sem erros. Depois `npm run dev` (ou `pnpm dev`) e abrir `http://localhost:3000/admin`: (a) deslogado → formulário de login; (b) logado com usuário comum → "Acesso restrito" e, na aba Network, nenhuma requisição para `/admin/`; (c) logado como admin → shell com as três abas trocando o esqueleto; (d) apagar o token (`localStorage.removeItem('headstock:token')`) e clicar em qualquer aba que faça chamada (após Tarefa 3) volta ao login — repetir este item ao fim da Tarefa 3.

---

### Task 3: Aba Denúncias e moderação (RF14)

**Files:**
- Modify: `components/admin/denuncias.tsx`

**Interfaces:**
- Consumes: `DenunciaAdmin`, `StatusDenuncia`, `rotuloStatusDenuncia` (Tarefa 1); `PropsAba` (Tarefa 2); `Modal({ titulo, onClose, children })`; `formatarDataHora` de `@/lib/formatar`.
- Produces: `export function Denuncias({ avisar }: PropsAba)`.

Endpoints: `GET /admin/denuncias?status=` (omitir `status` para "Todas"); `PATCH /admin/denuncias/:id` body `{ status: 'em_analise' | 'resolvida' | 'descartada', resolucao?: string }`; `POST /admin/anuncios/:id/remover` (sem corpo, 204); `POST /admin/usuarios/:id/banimento` body `{ banido: boolean }`.

- [ ] **Step 1: Lista com filtro.** Filtro por status (padrão `'aberta'`, opção "Todas"); recarrega ao trocar; estados: carregando, erro (com botão "Tentar de novo"), vazio ("Nenhuma denúncia neste filtro."). Cada cartão mostra motivo, descrição, autor, data, status, e o alvo: título do anúncio (com seu `status`), nome do usuário denunciado (com selo "Banido" se `banido`) e o trecho da mensagem, cada um só se não for `null`.
- [ ] **Step 2: Análise.** Botões "Em análise", "Resolver", "Descartar" abrem um `Modal` com campo opcional "Resolução" (máx. 2000) e confirmam com `PATCH`; ao sucesso, `avisar('sucesso', …)` e recarregar a lista.
- [ ] **Step 3: Moderação.** Se `anuncio` existe e `anuncio.status !== 'removido'`: botão "Remover anúncio" com confirmação em `Modal` → `POST …/remover`. Se `usuarioDenunciado` existe: botão "Banir usuário" ou "Desbanir usuário" (conforme `banido`) com confirmação → `POST …/banimento`. Estado `ocupado: number | null` (id da denúncia) desabilita os botões do cartão durante a chamada. Em erro, `avisar('erro', mensagemDeErro(erro))` (inclui a recusa do backend para banir administrador) e a lista não é alterada.
- [ ] **Step 4: Verificar** — Run: `npx tsc --noEmit` — Expected: sem erros. Manual como administrador: filtrar por cada status; marcar uma denúncia como "Em análise" e ver o filtro refletir; remover um anúncio de teste e conferir em `GET /anuncios` que sumiu; banir e desbanir um usuário de teste; tentar banir `admin@headstock.dev` (se aparecer em alguma denúncia) e ver o aviso de erro; clicar duas vezes rápido em "Remover anúncio" e conferir na aba Network uma única chamada; repetir o item (d) da Tarefa 2.

---

### Task 4: Aba Disputas (RF15, RN04)

**Files:**
- Modify: `components/admin/disputas.tsx`

**Interfaces:**
- Consumes: `acoesDaDisputa`, `rotuloAcaoDisputa`, `AcaoDisputa` (Tarefa 1); `Pedido`, `rotuloStatusPedido`, `formatarMoeda`, `formatarDataHora`; `PropsAba`; `Modal`.
- Produces: `export function Disputas({ avisar }: PropsAba)`.

Endpoints: `GET /admin/disputas` → `Pedido[]` (com `anuncio` e `comprador`); `POST /admin/pedidos/:id/resolucao` body `{ acao: AcaoDisputa, observacao?: string }`.

- [ ] **Step 1: Lista.** Cartões com título do anúncio, comprador, `valorTotal`, `rotuloStatusPedido[statusPedido]`, `motivoDisputa`, `resolucaoDisputa` (se houver), `prazoDisputaAte` e `dataEntrega` (para conferir a janela de 48 h da RN04). Estados carregando/erro/vazio ("Nenhuma disputa aguardando resolução.").
- [ ] **Step 2: Ações.** Um botão por item de `acoesDaDisputa(p.statusPedido)`; cada um abre `Modal` de confirmação com campo opcional "Observação" (máx. 2000) e, para `estornar` e `cancelar_venda`, aviso de que o valor é estornado/venda cancelada (estorno é simulado). Confirmar → `POST …/resolucao`; sucesso: `avisar('sucesso', …)` e recarregar; erro (inclui 409 de status incompatível): `avisar('erro', mensagemDeErro(erro))` e recarregar. Botões do cartão desabilitados durante a chamada.
- [ ] **Step 3: Verificar** — Run: `npx tsc --noEmit` — Expected: sem erros. Manual: com um pedido `em_disputa` de teste, autorizar devolução e ver o cartão passar a mostrar só "Estornar valor"; estornar e ver sumir da lista; outro pedido: "Manter venda" e "Cancelar venda"; duplo clique em "Confirmar" gera uma única chamada.

---

### Task 5: Aba Catálogo (RF13)

**Files:**
- Modify: `components/admin/catalogo.tsx`

**Interfaces:**
- Consumes: `Instrumento` de `@/lib/models`; `CATEGORIAS_CATALOGO` (Tarefa 1); `PropsAba`; `Modal`.
- Produces: `export function Catalogo({ avisar }: PropsAba)`.

Endpoints: `GET /instrumentos?q=&categoria=` (público); `POST /instrumentos` e `PATCH /instrumentos/:id` com corpo `{ marca, modelo, categoria, tipoCaptacao?, numeroCordas?, orientacao?, especificacoes? }`; `DELETE /instrumentos/:id`. Limites do backend: marca ≤ 80, modelo ≤ 120, categoria ≤ 60, tipoCaptacao ≤ 60, orientacao ≤ 30, numeroCordas inteiro 0–18, valores de `especificacoes` string/número/booleano.

- [ ] **Step 1: Lista com busca.** Campo de busca (`q`, com atraso de 300 ms como em `app/page.tsx`) e filtro de categoria; tabela marca · modelo · categoria · cordas; estados carregando/erro/vazio ("Nenhum instrumento encontrado."); botões "Novo instrumento", "Editar", "Excluir".
- [ ] **Step 2: Formulário em `Modal`** (criar e editar, mesmos campos). Marca, modelo e categoria obrigatórios (`select` com `CATEGORIAS_CATALOGO`); tipo de captação, orientação e número de cordas opcionais; editor de especificações como linhas chave/valor (adicionar/remover linha; valor numérico vira número, `true`/`false` vira booleano, resto string; chaves vazias ignoradas). Validar no cliente antes de enviar (campos obrigatórios, `numeroCordas` entre 0 e 18, tamanhos máximos); no `PATCH` enviar o corpo completo do formulário.
- [ ] **Step 3: Exclusão** com confirmação em `Modal` ("Anúncios já publicados mantêm sua própria cópia"); `DELETE` e recarregar. Botões desabilitados durante a chamada.
- [ ] **Step 4: Verificar** — Run: `npx tsc --noEmit` — Expected: sem erros. Manual: criar "Teste Marca / Teste Modelo" em Guitarras e achá-lo pela busca e em `GET /instrumentos`; editar o modelo; salvar com marca vazia mostra erro sem chamar a API; excluir e ver sumir; conferir na home que o catálogo mestre usado ao anunciar reflete a mudança.

---

### Task 6: Link "Admin" no cabeçalho e verificação final

**Files:**
- Modify: `components/layout/header.tsx` (prop nova `admin?: boolean`)
- Modify: `app/page.tsx` (passar `admin={usuario?.tipo === 'administrador'}` ao `<Header>`)

**Interfaces:**
- Consumes: `Header({ onNavigate, onSearch, logado })` existente.
- Produces: `Header({ onNavigate, onSearch, logado, admin })`; com `admin` verdadeiro mostra, ao lado do ícone de perfil, um `<a href="/admin">` com ícone `ShieldCheck` de `lucide-react`, `aria-label="Painel administrativo"`; também no menu móvel.

- [ ] **Step 1: Implementar** o link conforme Interfaces; sem `admin`, o cabeçalho fica idêntico ao atual.
- [ ] **Step 2: Verificação final.** Run: `npx tsc --noEmit` — Expected: sem erros; `npm run build` — Expected: build conclui. Manual: usuário comum não vê o link; admin vê, clica e cai em `/admin` já logado (sem pedir login de novo); "Voltar ao site" volta à home logado. Percorrer os seis itens de Review Focus.
- [ ] **Step 3: Deploy.** Perguntar ao usuário se quer commitar e enviar; o `/admin` entra no mesmo projeto Vercel do frontend, sem variável nova.
