# Dashboard Mayor DEV OPS

Painel interno da MAYOR DEV OPS para monitorar as páginas dos clientes: se estão no ar (HTTP) e se os formulários estão chegando ao CRM Clint. Projeto: Mayor Ops Control Center.

**Status:** PLANEJADO. Nenhum código de aplicação ainda; aguardando aprovação da arquitetura (Etapa 3) e do design (Etapa 4).

## Documentos

| Etapa | Documento | Situação |
|---|---|---|
| 1. Auditoria | [Relatório de auditoria](https://claude.ai/artifact/SKahQke6MQjeyAdtjJaRjX) | Aprovado em 2026-12-06 |
| 2. Requisitos | [Requisitos](https://claude.ai/artifact/N7SGiLg5HBtcPyKEV9ydGR) | Aprovado em 2026-12-06 |
| 3. Arquitetura | [docs/arquitetura.md](docs/arquitetura.md) | Aguardando aprovação |
| ADRs | [docs/adr/](docs/adr/) | Propostos |

## Stack (ADR 0001)

Next.js (App Router) + TypeScript strict + Tailwind + shadcn/ui na Vercel; Supabase (Auth com MFA, Postgres com RLS, Edge Functions, pg_cron) para dados e verificações agendadas.

## Segurança

Segredos só em variáveis de ambiente (`.env*` está no `.gitignore`; apenas `.env.example`, sem valores, será versionado). Login com bloqueio após 6 tentativas e MFA obrigatório (ADR 0003).
