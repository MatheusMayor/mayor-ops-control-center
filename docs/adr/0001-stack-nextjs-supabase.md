# ADR 0001 — Stack: Next.js + Supabase em monólito modular

**Data:** 2026-12-06
**Status:** Proposta
**Projeto:** Dashboard Mayor DEV OPS (Mayor Ops Control Center)
**Especialidade líder:** Backend · Apoio: Frontend, Security

## Contexto
Painel interno, poucos usuários (equipe MAYOR), até ~200 páginas monitoradas, verificações a cada 5 min e conciliação com o Clint a cada 15 min. Custo baixo e manutenção simples são prioridade. A fase 2 (Solicitações) precisa caber sem reescrever.

## Opções consideradas
| Opção | Vantagens | Desvantagens | Custo | Risco |
|---|---|---|---|---|
| A. Next.js + Supabase (Auth, Postgres/RLS, Edge Functions, pg_cron) | Padrão MAYOR para MVP/painel; sem servidor próprio; RLS nativo; agendador incluso | Lógica dividida entre Next e Edge Functions (Deno) | R$ 0 em dev/staging; Supabase Pro US$ 25/mês em produção | Baixo |
| B. Next.js + NestJS + Postgres + Redis/BullMQ | Controle total de jobs e filas | Servidor extra, Redis, mais manutenção; exagero para o volume | Railway/Render + Redis | Médio |
| C. Ferramenta pronta (Uptime Kuma, UptimeRobot) + painel | Rápido para HTTP | Não resolve conciliação com o Clint nem regras próprias; dados fora do nosso banco | Variável | Médio |

## Decisão
Opção A. Next.js (App Router, TypeScript strict, Tailwind, shadcn/ui, Recharts, TanStack Table) na Vercel; Supabase para Auth, Postgres com RLS, Edge Functions e pg_cron + pg_net. Módulos: `catalog`, `monitoring`, `integrations/clint`, `identity`, `security`; `requests` reservado para a fase 2 (sem tabelas).

## Consequências
- Positivas: um banco, um provedor de auth, nenhum servidor para manter; segue a matriz da Skill de back-end sem desvio.
- Negativas / dívidas: checagem HTTP sai de uma única região; Vercel Hobby não serve para uso comercial (produção em Vercel Pro).
- Monitorar: duração do ciclo de verificação (alvo < 60 s para 200 páginas) e consumo de invocações de Edge Functions.

## Revisão
Ao passar de 500 páginas, ao precisar de alertas com fila, ou na fase 2.
