# BubbleLab

Bubble shooter (Phaser 3) + Next.js 14, carteira Supabase, pagamentos VenoPag (PIX / saque).

## Checklist de produção

1. **Supabase** — executar `lib/db/schema.sql` (instalação nova) ou migrações `002` e `003` em ordem.
2. **Auth** — ativar e-mail/senha; opcional: `app_metadata.role = admin` no painel.
3. **`.env`** — copiar `.env.example` → `.env.local` (dev) ou variáveis na Vercel (prod).
4. **VenoPag** — webhook único: `https://<dominio>/api/webhooks/venopag` (depósitos + saques).
5. **Cron** — `CRON_SECRET` na Vercel; job em `vercel.json` chama `/api/cron/process-withdrawals` a cada 5 min (libera primeiros saques após o delay).
6. **Health** — `GET /api/health` lista variáveis faltantes em produção.

## Desenvolvimento

```bash
npm install
cp .env.example .env.local
# Preencha ao menos SUPABASE_SERVICE_ROLE_KEY para Postgres (rodadas/saques)
npm run dev
```

| Rota | Descrição |
|------|-----------|
| `/` | Jogo |
| `/login`, `/signup` | Conta |
| `/admin` | Métricas |
| `/api/health` | Status |

## Variáveis principais

| Variável | Uso |
|----------|-----|
| `NEXT_PUBLIC_APP_URL` | Webhooks VenoPag (HTTPS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Rodadas, depósitos, saques, cron |
| `VENOPAG_*` | API + assinatura webhook |
| `CRON_SECRET` | Proteção do endpoint de cron |
| `ADMIN_EMAILS` | Acesso `/admin` |
| `WITHDRAW_FAST_DEV` | Primeiro saque ~2 min em dev |

## Produção (Vercel)

**URL:** [https://bubblelab-six.vercel.app](https://bubblelab-six.vercel.app)

Projeto: `vgsexex001s-projects/bubblelab`. Cron diário (`0 8 * * *`) por limite do plano Hobby.

## Deploy (Vercel)

```bash
npm run build
```

- Framework: Next.js, root do repositório.
- Adicionar todas as variáveis de `.env.example`.
- O `vercel.json` registra o cron; a Vercel envia `Authorization: Bearer $CRON_SECRET` automaticamente nas invocações agendadas.

### Edge Function (opcional)

```bash
supabase functions deploy game-round --project-ref <ref>
```

Usa as mesmas tabelas `pending_rounds` / `demo_sessions`; o app Next continua sendo o cliente padrão via `/api/game/round/*`.

## Scripts

```bash
npm run lint
npm run build
NODE_ENV=production npm run verify:env   # valida env de produção
```

## Compliance

Jogos com dinheiro real no Brasil exigem licenças e obrigações legais. Use este código apenas com assessoria jurídica adequada.