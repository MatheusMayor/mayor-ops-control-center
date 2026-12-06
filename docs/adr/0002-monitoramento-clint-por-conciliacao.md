# ADR 0002 — Monitoramento do Clint por conciliação via API (somente leitura)

**Data:** 2026-12-06
**Status:** Proposta
**Projeto:** Dashboard Mayor DEV OPS
**Especialidade líder:** Backend · Apoio: Security, QA

## Contexto
É preciso provar que os formulários das páginas chegam ao CRM Clint sem enviar dados de teste para produção. Documentação oficial (consultada em 2026-12-06):
- Token de API só no plano Elite; header `api-token`; base `https://api.clint.digital`.
- `GET /v1/deals` aceita `origin_id`, `created_at_start`, `created_at_end`, `limit` (até 1000) e paginação.
- Webhooks públicos (`PUT /v2/webhooks`) cobrem apenas SMS, voz e WhatsApp (HMAC `X-Clint-Signature`). Não há evento de negócio criado.
- Limite de requisições não documentado.

## Opções consideradas
| Opção | Vantagens | Desvantagens | Risco |
|---|---|---|---|
| A. Conciliação: contar negócios por origem a cada 15 min | Evidência real de recebimento; só leitura; sem tocar nas páginas | Depende de 1 origem exclusiva por página; silêncio não prova falha | Baixo |
| B. Webhook do Clint para "negócio criado" | Tempo real | Não existe na API pública | — |
| C. Envio sintético periódico | Prova ponta a ponta | Cria dados em produção; exige autorização | Alto sem autorização |
| D. Registro na origem do envio (código nosso avisa o Control Center) | Mostra tentativas x confirmações | Só serve para páginas com backend nosso | Baixo |

## Decisão
A como padrão; D opcional por página (endpoint `POST /api/ingest/submission` com HMAC); C desligado até autorização explícita.
Regras: INTEGRAÇÃO ATIVA se houve negócio na janela; alerta "sem envios no período" se a consulta funcionou e nada entrou; INTEGRAÇÃO COM FALHA após 2 erros seguidos da API; NÃO CONFIGURADO sem origem.
Gravamos só `deal_count` e `last_deal_created_at`. Nome, e-mail e telefone que a API devolve são descartados em memória.

## Consequências
- Positivas: zero dado pessoal de lead no nosso banco (LGPD); nenhuma escrita no Clint.
- Negativas: páginas que dividem a mesma origem não podem ser separadas; é preciso reorganizar origens no Clint.
- Monitorar: respostas 429 do Clint (backoff exponencial, 1 requisição por vez, timeout 10 s).

## Revisão
Se o Clint publicar webhook de negócio criado, ou se o volume exigir outra estratégia.
