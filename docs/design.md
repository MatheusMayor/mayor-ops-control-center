# Dashboard Mayor DEV OPS — Direção visual (Etapa 4)

Status: **PLANEJADO** · Lidera: UX/UI (CTO, sem Skill MAYOR de UX/UI) · Apoio: Frontend
Protótipo navegável com dados DEMO: https://claude.ai/artifact/QRb3kPK8hAj94jBt5GiG4v

## Tokens

| Token | Valor | Uso |
|---|---|---|
| `bg` | `#060B1A` | fundo (navy profundo) |
| `surface-1` | `#0A1430` | cards e tabelas |
| `surface-2` | `#0E1B3D` | cards de KPI, hover de linha `#0F1C3D` |
| `border` | `#1B2D57` / `#16264D` | bordas finas, sem sombras |
| `text` | `#E6EDF7` | texto principal |
| `text-muted` | `#A9B8D6` / `#93A4C3` | rótulos (contraste AA sobre `surface-1`) |
| `accent` | `#1D4ED8` → `#22D3EE` | botão principal, foco `#38BDF8`, marca |
| `ok` | `#34D399` | ONLINE, INTEGRAÇÃO ATIVA |
| `warn` | `#FBBF24` | DEGRADADO, SEM ENVIOS NO PERÍODO |
| `danger` | `#F87171` | OFFLINE, INTEGRAÇÃO COM FALHA |
| `info` | `#60A5FA` | AGUARDANDO VERIFICAÇÃO |
| `neutral` | `#94A3B8` | NÃO CONFIGURADO |
| `demo` | `#C4B5FD` | selo DEMO |

Tipografia: Space Grotesk (títulos), Inter (interface), JetBrains Mono (URLs, códigos HTTP, latência).
Raios: 10 px (controles), 14 px (cards), 999 px (selos).

## Efeitos

- **Lava:** 2–3 manchas desfocadas (azul `#1D4ED8`, ciano `#0891B2`, índigo `#4338CA`) animadas em 18–26 s só no cabeçalho e no login; nunca atrás de tabelas. Desligadas com `prefers-reduced-motion`.
- **Ícones interativos (Lucide):** hover e foco de teclado elevam 2 px, escalam 1,12 e ganham brilho ciano; o ícone de atualizar gira 180°.
- **Cards de KPI:** sobem 3 px no hover.

## Regras

- Status sempre com símbolo + texto + cor (● ▲ ✕ ◌ –), nunca só cor.
- Disponibilidade e integração CRM em selos e painéis separados.
- Dados DEMO sempre com selo e aviso no menu.
- Solicitações no menu com selo "Em breve" (fase 2).
