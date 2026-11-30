# Painel administrativo (frontend) — design curto

Data: 2026-11-16 · Tamanho: mudança média, só frontend · Status: implementado (com desvio — ver abaixo)

> **Como foi implementado (2026-11-30).** O painel entrou no `main` pela **abordagem A**, não pela B:
> uma view `admin` dentro de `app/page.tsx` (URL `/admin` via rewrite em `next.config.mjs`), com todo o
> código em `components/admin/admin.tsx` (commits `7c131fa`, `20c8cfa`). A sessão é a mesma do site, então
> não há segunda chamada de `useSessao`. Depois foram acrescentados: confirmação antes de ações destrutivas
> (remover anúncio, banir, estornar, cancelar venda, excluir instrumento), rótulos amigáveis nas mensagens
> de disputa, estado vazio na tabela do catálogo e a tela "Acesso restrito" para usuário comum em `/admin`.
> Fora do escopo entregue: editor de `especificacoes` no formulário do catálogo.

## Intenção e porquê
Projeto acadêmico (INE 5417): cada requisito do administrador precisa de uma tela demonstrável.
- **RF13** gerenciar o catálogo mestre de instrumentos (marcas, modelos, especificações).
- **RF14** remover anúncios e banir usuários denunciados.
- **RF15** resolver disputas: cancelar venda, autorizar devolução, estornar (RN04: janela de 48 h).

O backend já tem todos os endpoints (`/instrumentos`, `/admin/denuncias`, `/admin/anuncios/:id/remover`,
`/admin/usuarios/:id/banimento`, `/admin/disputas`, `/admin/pedidos/:id/resolucao`). Falta a interface.

## Metas
- Rota própria `/admin` (escolha do usuário: abordagem B), com layout próprio e navegação por abas/seções:
  Catálogo, Denúncias, Disputas.
- Acesso só para `usuario.tipo === 'administrador'`; os demais são redirecionados para `/`.
- Visual coerente com o app atual (mesmos componentes de `components/ui`, Tailwind, textos em português).

## Não metas / anti-metas
- Sem métricas (citadas em 2.2 da especificação, mas sem RF nem endpoint). Pode virar tarefa futura.
- Sem alterar o backend, exceto se a construção revelar uma lacuna (ver "Deixado ao construtor").
- Sem listar todos os anúncios/usuários da plataforma: a moderação parte das denúncias.
- A tela admin nunca deve parecer segura só por esconder o link: a proteção real é o `auth: 'admin'` do backend.

## Restrições
- RNF05: toda comunicação via `lib/api.ts`. RNF09: deploy na Vercel (rota nova no mesmo projeto do frontend).
- A sessão hoje vive em `useSessao()` dentro de `app/page.tsx`; o token fica em localStorage
  (`tokenStorage`), então `/admin` chama `useSessao()` por conta própria e revalida com `GET /usuarios/me`.
- Mensagens de erro ao usuário passam por `mensagemDeErro` (sem status HTTP nem códigos RF).

## Abordagens consideradas
- **A.** Nova "view" dentro de `app/page.tsx` com abas. Simples, mas aumenta uma página já com 260 linhas.
- **B (escolhida pelo usuário).** Rota `app/admin/page.tsx` com layout próprio. Separa o código admin do
  marketplace e permite URL direta; custo: segunda chamada de `useSessao` e um layout a mais.

## Design
```
app/admin/layout.tsx     casca do painel: cabeçalho "Headstock Admin", abas, botão Sair / Voltar ao site
app/admin/page.tsx       guarda de acesso (carregando → login admin → painel); aba padrão: Denúncias
components/admin/
  catalogo.tsx           lista com busca (GET /instrumentos?q=), criar/editar/excluir (RF13)
  denuncias.tsx          fila filtrável por status; marcar em análise/resolvida/descartada com resolução;
                         atalhos "Remover anúncio" e "Banir/Desbanir usuário" no contexto da denúncia (RF14)
  disputas.tsx           pedidos em disputa/devolução; ações cancelar_venda, autorizar_devolucao,
                         estornar, manter_venda, com observação opcional (RF15)
```
- Visitante ou usuário comum em `/admin`: tela "Acesso restrito" com link para o site (não revela nada).
- Visitante não logado: formulário de login reaproveitando `AuthForm`; após entrar como admin, mostra o painel.
- Link "Admin" no `Header` só aparece para administradores.
- Ações destrutivas (remover, banir, estornar, excluir instrumento) pedem confirmação antes de chamar a API
  e recarregam a lista depois; erros aparecem como aviso, como no resto do app.

## Decisões minhas (confirme ao ler)
- Aba padrão Denúncias (é onde a moderação começa).
- Sem testes automatizados de UI (o projeto não tem framework de teste); verificação manual contra a API
  implantada com `admin@headstock.dev`.
- Sem biblioteca nova: formulários e tabelas com os componentes existentes.

## Deixado ao construtor
- Campos exatos do formulário de instrumento (seguir `instrumentoBase` em `backend/src/rotas/instrumentos.js`
  e as especificações por categoria já usadas em `components/sell/*`).
- Detalhes de layout das tabelas em telas pequenas.
- Se faltar dado para decidir uma disputa (ex.: ver as mensagens ou fotos do pedido), registrar a lacuna
  em vez de inventar endpoint.
