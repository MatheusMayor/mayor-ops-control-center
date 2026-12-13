# Dashboard Mayor DEV OPS

Painel interno da MAYOR DEV OPS para monitorar as páginas dos clientes: se estão no ar (HTTP) e se os formulários estão chegando ao CRM Clint. Projeto: Mayor Ops Control Center.

**Status:** fatia 1 do MVP IMPLEMENTADA (login com MFA e bloqueio, papéis, cadastro de páginas, telas). Monitores HTTP e Clint chegam nas fatias 2 e 3; até lá os status só mudam com dados DEMO.

## Documentos

| Etapa | Documento | Situação |
|---|---|---|
| 1. Auditoria | [Relatório de auditoria](https://claude.ai/artifact/SKahQke6MQjeyAdtjJaRjX) | Aprovado em 2026-12-06 |
| 2. Requisitos | [Requisitos](https://claude.ai/artifact/N7SGiLg5HBtcPyKEV9ydGR) | Aprovado em 2026-12-06 |
| 3. Arquitetura | [docs/arquitetura.md](docs/arquitetura.md) | Aprovado em 2026-12-07 |
| 4. Design | [docs/design.md](docs/design.md) | Aprovado em 2026-12-07 |
| ADRs | [docs/adr/](docs/adr/) | Aceitos |

## Stack (ADR 0001)

Next.js (App Router) + TypeScript strict + Tailwind + shadcn/ui na Vercel; Supabase (Auth com MFA, Postgres com RLS, Edge Functions, pg_cron) para dados e verificações agendadas.

## Segurança

Segredos só em variáveis de ambiente (`.env*` está no `.gitignore`; apenas `.env.example`, sem valores, é versionado). Login com bloqueio após 6 tentativas e MFA obrigatório (ADR 0003).

## Estrutura

```
src/
  app/(auth)/       login, mfa, definir-senha (páginas públicas ou com sessão AAL1)
  app/(app)/        dashboard, paginas, incidentes, seguranca, configuracoes (exigem MFA)
  app/api/health    verificação de vida
  components/       ui/ (botões, campos) e componentes do painel
  domain/           regras puras: status e KPIs
  schemas/          validação de entrada (zod)
  server/           ações de servidor, consultas, segurança de login, auditoria
  proxy.ts          sessão Supabase, exigência de MFA e CSP com nonce
supabase/
  migrations/       esquema, RLS e papéis
  seed.sql          dados DEMO (nunca em produção)
tests/unit/         testes Vitest
```

## Rodar localmente

Requisitos: Node 22 e um projeto Supabase (ou `supabase start` com Docker).

```bash
npm ci
cp .env.example .env.local   # preencha URL, chave anon e service role
npm run dev                  # http://localhost:3000
```

### Banco

1. Aplique `supabase/migrations/` (`supabase db push` ou cole no SQL Editor).
2. Só em desenvolvimento ou staging, rode `supabase/seed.sql` para ter páginas DEMO. **Nunca em produção.**
3. Em Auth → URL Configuration, defina o Site URL do ambiente.
4. Em Auth → Email Templates → *Invite user*, use o link:
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite`
   (em *Reset password*, o mesmo com `type=recovery`).
5. Em Auth → Providers → Email, desative o cadastro público (*Allow new users to sign up*). O acesso é só por convite.
6. Em Auth → Multi-Factor, deixe TOTP habilitado.

### Primeiro admin

Convide o primeiro usuário pelo painel do Supabase (Auth → Users → Invite), conclua senha e MFA, e promova-o no SQL Editor:

```sql
update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'SEU_EMAIL');
```

Os próximos usuários são convidados pela tela **Configurações** do próprio painel.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor local |
| `npm run lint` | ESLint |
| `npm run typecheck` | tipos das rotas + `tsc --noEmit` |
| `npm test` | testes unitários (Vitest) |
| `npm run build` | build de produção |

A CI (`.github/workflows/ci.yml`) roda lint, typecheck, testes, build e `npm audit` em todo PR.

## Papéis

| Papel | Pode |
|---|---|
| `admin` | tudo, incluindo usuários, cadastro e tela de Segurança; alterna entre visão completa e simples |
| `operador` | ver tudo e reconhecer incidentes |
| `leitura` | só ver; o dashboard abre na visão simples (4 números + lista do que precisa de atenção) |

Toda leitura e escrita passa pelo RLS, que também exige sessão com MFA (AAL2).

## Deploy

Vercel (staging antes de produção). Variáveis do `.env.example` configuradas no painel da Vercel; `SUPABASE_SERVICE_ROLE_KEY` só no servidor. Deploy em produção somente com autorização.
