# Dashboard Mayor DEV OPS — Arquitetura (Etapa 3)

Status: **PLANEJADO** · Lidera: Backend · Apoio: Security, Frontend, QA · Data: 2026-12-06
Decisões: [ADR 0001](adr/0001-stack-nextjs-supabase.md) · [ADR 0002](adr/0002-monitoramento-clint-por-conciliacao.md) · [ADR 0003](adr/0003-bloqueio-de-login-e-mfa.md)

## 1. Visão geral

```mermaid
flowchart LR
  U[Equipe MAYOR<br/>navegador] -->|HTTPS + sessão| N[Next.js na Vercel<br/>Server Components + Server Actions]
  N -->|RLS como usuário| DB[(Supabase Postgres)]
  N -->|login| AUTH[Supabase Auth + MFA]
  CRON[pg_cron] -->|pg_net + segredo| EF1[Edge Function monitor-http]
  CRON -->|pg_net + segredo| EF2[Edge Function clint-sync]
  EF1 -->|GET https| P[Páginas dos clientes]
  EF2 -->|GET /v1/deals| C[API do Clint]
  EF1 -->|service role| DB
  EF2 -->|service role| DB
  F[Formulários com backend nosso<br/>opcional] -->|POST HMAC| N
```

O navegador nunca recebe o token do Clint nem a chave service role. As Edge Functions são as únicas que usam essas chaves.

## 2. Estrutura de pastas

```
src/
  app/
    (auth)/login/            # login + MFA
    (app)/dashboard/         # home
    (app)/paginas/           # Páginas e links + [id] detalhe
    (app)/incidentes/
    (app)/configuracoes/     # clientes, páginas, usuários, segurança
    api/health/route.ts
    api/ingest/submission/route.ts   # opcional, HMAC
  components/ui/             # shadcn/ui
  components/features/       # kpi-card, status-badge, uptime-strip, lava-background...
  server/
    catalog/  monitoring/  identity/  security/  integrations/clint/
    requests/                # fase 2: só README, sem código
  schemas/                   # Zod
  lib/                       # supabase clients (server-only), sentry
supabase/
  migrations/
  functions/monitor-http/  functions/clint-sync/
tests/unit  tests/integration  tests/e2e
docs/adr
```

## 3. Modelo de dados

```mermaid
erDiagram
  clients ||--o{ pages : possui
  pages ||--o{ http_checks : gera
  pages ||--o{ integration_checks : gera
  pages ||--o{ incidents : tem
  profiles ||--o{ audit_log : executa
  profiles ||--o{ incidents : reconhece
  clients {
    uuid id PK
    text name UK
    boolean active
    timestamptz created_at
    timestamptz updated_at
  }
  pages {
    uuid id PK
    uuid client_id FK
    text name
    text url UK "https apenas"
    uuid clint_origin_id UK "nulo = NAO CONFIGURADO"
    int expected_window_hours "padrao 24"
    int latency_threshold_ms "padrao 3000"
    boolean is_demo
    boolean active
    text http_status "AGUARDANDO|ONLINE|DEGRADADO|OFFLINE"
    timestamptz http_status_since
    text crm_status "NAO_CONFIGURADO|AGUARDANDO|ATIVA|SEM_ENVIOS|FALHA"
    timestamptz crm_status_since
    timestamptz last_checked_at
    timestamptz last_confirmed_submission_at
    int consecutive_http_failures
    int consecutive_crm_failures
  }
  http_checks {
    bigint id PK
    uuid page_id FK
    timestamptz checked_at
    int status_code
    int latency_ms
    text error_kind "timeout|dns|tls|http|network"
    boolean ok
  }
  integration_checks {
    bigint id PK
    uuid page_id FK
    timestamptz checked_at
    text source "clint_api|ingest"
    boolean ok
    int deal_count
    timestamptz last_deal_created_at
    int api_status_code
    text error_kind
  }
  incidents {
    uuid id PK
    uuid page_id FK
    text kind "HTTP|CRM"
    timestamptz opened_at
    timestamptz resolved_at
    text summary
    uuid acknowledged_by FK
    text ack_note
  }
  profiles {
    uuid id PK "= auth.users.id"
    text full_name
    text role "admin|operador|leitura"
    boolean active
  }
  audit_log {
    bigint id PK
    uuid actor_id FK
    text action
    text entity
    uuid entity_id
    jsonb details "sem segredos"
    timestamptz created_at
  }
```

Tabelas de segurança e operação (sem FK obrigatória para `profiles`, porque registram tentativas de e-mails que podem não existir):

| Tabela | Colunas principais | Retenção |
|---|---|---|
| `login_attempts` | id, email_hash (SHA-256), ip, success, created_at | 30 dias |
| `login_blocks` | id, kind (EMAIL/IP), key, blocked_until, unblocked_by, created_at | 1 ano |
| `security_alerts` | id, kind (FALHAS/BLOQUEIO), email_masked, ip, attempts, read_at, created_at | 1 ano |
| `scheduler_runs` | id, job (monitor-http/clint-sync), started_at, finished_at, pages, errors | 30 dias |

Regras gerais: UUID, `timestamptz` em UTC, `created_at`/`updated_at`, migrations versionadas. Status atual fica desnormalizado em `pages` (atualizado na mesma transação da verificação) para a home ler uma tabela só. Agregados diários de disponibilidade por view materializada, atualizada pelo pg_cron.

Retenção: `http_checks` e `integration_checks` 90 dias; `incidents` e `audit_log` 1 ano; limpeza por job diário.

## 4. Permissões (RLS + verificação no servidor)

| Tabela | leitura | operador | admin |
|---|---|---|---|
| clients, pages | ler | ler | ler, criar, editar, desativar |
| http_checks, integration_checks | ler | ler | ler |
| incidents | ler | ler + reconhecer | ler + reconhecer |
| profiles | ler o próprio | ler o próprio | ler todos, convidar, mudar papel |
| audit_log, login_*, security_alerts | — | — | ler; desbloquear |
| scheduler_runs | ler | ler | ler |

Escritas de verificações só pela service role (Edge Functions). Nenhuma política permite `insert` em `http_checks` a partir do navegador. Cada Server Action valida a sessão, o MFA (`aal2`) e o papel antes de agir, além do RLS.

## 5. Fluxos

**monitor-http (a cada 5 min):** busca páginas ativas → em lotes de 20, GET com timeout 10 s, até 5 redirects, só https, bloqueia IPs privados/loopback/link-local após resolver DNS → grava `http_checks` → recalcula status (ONLINE ≤ limite; DEGRADADO acima do limite ou 1 falha nas últimas 3; OFFLINE com 2 falhas seguidas) → abre/fecha incidente → grava `scheduler_runs`.

**clint-sync (a cada 15 min):** para cada página com origem → `GET /v1/deals?origin_id=…&created_at_start=<última checagem>&limit=1000` → guarda só contagem e maior `created_at` → status ATIVA / SEM_ENVIOS / FALHA (2 erros seguidos) → incidentes. Uma requisição por vez, backoff exponencial em 429/5xx.

**login:** Server Action → bloqueio ativo? → `signInWithPassword` → falha registra tentativa (e-mail em hash) e avalia 3/6 → sucesso exige TOTP (`aal2`) → sessão em cookie HttpOnly/Secure/SameSite=Lax.

**Saúde do agendador:** se o último `scheduler_runs` de um job tiver mais de 15 min, a interface mostra faixa de aviso "monitoramento atrasado".

## 6. Contratos

Leituras de tela: Server Components consultando o Supabase com a sessão do usuário (RLS). Escritas: Server Actions com Zod.

| Ação | Quem | Entrada (Zod) | Efeito |
|---|---|---|---|
| `signIn` | público | email, password | regras do ADR 0003 |
| `verifyMfa` | sessão aal1 | code (6 dígitos) | eleva para aal2 |
| `createClient` / `updateClient` | admin | name, active | auditoria |
| `createPage` / `updatePage` | admin | name, url https, client_id, clint_origin_id?, expected_window_hours 1–720, latency_threshold_ms 500–10000 | auditoria |
| `deactivatePage` | admin | id | sem exclusão física; auditoria |
| `runCheckNow` | operador, admin | page_id | chama monitor-http para 1 página; limite 1 por minuto por página |
| `acknowledgeIncident` | operador, admin | id, note ≤ 280 | auditoria |
| `inviteUser` / `changeRole` | admin | email, role | auditoria |
| `unblockLogin` | admin | block_id | auditoria |
| `markAlertsRead` | admin | ids[] | — |

Rotas HTTP:

| Rota | Auth | Resposta |
|---|---|---|
| `GET /api/health` | pública | `{ status: "ok" }`, sem detalhes internos |
| `POST /api/ingest/submission` | HMAC `X-Signature` + `X-Timestamp` (janela 5 min) + `Idempotency-Key` | 202; erros em RFC 9457 |
| Edge Functions `monitor-http`, `clint-sync` | header com segredo do cron (comparação em tempo constante) | 200 com resumo do ciclo |

## 7. Variáveis de ambiente (`.env.example`, sem valores)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # só Edge Functions / servidor
CLINT_API_TOKEN=                  # só Edge Function clint-sync
CRON_SECRET=
INGEST_HMAC_SECRET=
SENTRY_DSN=
```

## 8. Revisão de segurança do desenho (QA Gate da Etapa 3)

Checklist "Desenho" (padrões MAYOR 04):

- [x] Dados pessoais mapeados: usuários internos (nome, e-mail, papel); tentativas de login (e-mail em hash, IP). Dados de leads **não** são gravados.
- [x] Base legal: legítimo interesse/execução de contrato para usuários internos e segurança do sistema (IP e tentativas). Confirmar com o jurídico se necessário.
- [x] Perfis de acesso com menor privilégio (leitura, operador, admin).
- [x] Autenticação por provedor confiável (Supabase Auth) + MFA obrigatório.
- [x] Integrações listadas: Clint (recebe só filtros de origem e data; devolve negócios dos quais guardamos contagem e data); páginas dos clientes (recebem um GET).

Ameaças consideradas:

| Ameaça | Mitigação |
|---|---|
| Força bruta no login | ADR 0003: bloqueio 6 tentativas, alerta, MFA, limites nativos |
| SSRF pelo cadastro de URL | só https, só admin, bloqueio de IPs privados após DNS, sem seguir redirect para IP privado |
| Vazamento do token do Clint | só na Edge Function; nunca em `NEXT_PUBLIC_`; `server-only`; secret scanning |
| Chamada indevida das Edge Functions | segredo do cron em header, comparação em tempo constante |
| Escalada de papel | RLS + checagem no servidor; mudança de papel só por admin e auditada |
| IDOR | RLS em todas as tabelas; IDs UUID |
| XSS | React escapa por padrão; sem `dangerouslySetInnerHTML`; CSP |
| Exposição de `.env` | `.gitignore`, push protection, teste de 404 em `/.env` e `/.git/config` |
| Dados DEMO confundidos com reais | `is_demo` + selo + exclusão dos KPIs + seed só fora de produção |

Status do QA Gate: **aguardando sua aprovação** (revisão feita por mim, CTO, com as regras das Skills de back-end e segurança; nenhum teste executado, porque não há código).
