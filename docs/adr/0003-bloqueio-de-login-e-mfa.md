# ADR 0003 — Bloqueio de login no servidor + MFA obrigatório

**Data:** 2026-12-06
**Status:** Proposta
**Projeto:** Dashboard Mayor DEV OPS
**Especialidade líder:** Security · Apoio: Backend, Frontend

## Contexto
Requisito do usuário: bloquear após 6 tentativas erradas e alertar o admin no painel. O Password Verification Hook do Supabase faria isso de forma nativa, mas só existe nos planos Teams e Enterprise (docs oficiais, 2026-12-06).

## Opções consideradas
| Opção | Vantagens | Desvantagens | Custo |
|---|---|---|---|
| A. Login via Server Action que conta falhas em tabela + MFA TOTP obrigatório | Funciona no Free/Pro; controle do alerta | O endpoint do Supabase Auth continua acessível com a chave pública | R$ 0 |
| B. Supabase Teams + Password Verification Hook | Bloqueio na própria camada de auth | Custo alto para painel interno | Alto |
| C. Só login por link mágico ou Google | Sem senha para adivinhar | Usuário pediu bloqueio por tentativas; depende do e-mail | R$ 0 |

## Decisão
Opção A. Regras: 6 falhas seguidas por e-mail → conta bloqueada 30 min; 6 falhas por IP em 15 min → IP bloqueado 30 min; alerta ao admin a partir de 3 falhas e em todo bloqueio; admin desbloqueia manualmente (auditado). Mensagem genérica ("e-mail ou senha inválidos"). MFA TOTP obrigatório para todos: quem contornar a Server Action e acertar a senha ainda precisa do segundo fator. Limites nativos de taxa do Supabase Auth continuam ativos.

## Consequências
- Positivas: atende o pedido sem custo extra; defesa em camadas.
- Negativas: IP compartilhado (mesma rede) pode bloquear colegas; mitigado pelo desbloqueio do admin.
- Monitorar: volume de alertas; falsos bloqueios.

## Revisão
Se a organização migrar para Supabase Teams, mover a contagem para o hook nativo.
