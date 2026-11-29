#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

OWNER="${GITHUB_OWNER:-vgsexex001}"
REPO="${GITHUB_REPO:-bubblelab_v1}"
BRANCH="${GITHUB_BRANCH:-main}"

if [[ -z "${GITHUB_TOKEN:-}" ]]; then
  echo "Defina GITHUB_TOKEN (escopo repo)."
  exit 1
fi

echo ">> Criando repositório ${OWNER}/${REPO} (se não existir)..."
status=$(curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  "https://api.github.com/repos/${OWNER}/${REPO}")

if [[ "$status" == "404" ]]; then
  curl -s -X POST \
    -H "Authorization: Bearer ${GITHUB_TOKEN}" \
    -H "Accept: application/vnd.github+json" \
    https://api.github.com/user/repos \
    -d "{\"name\":\"${REPO}\",\"description\":\"BubbleLab — bubble shooter + VenoPag\",\"private\":false}" \
    | head -c 200
  echo ""
fi

git branch -M "${BRANCH}" 2>/dev/null || true
git remote remove origin 2>/dev/null || true
git remote add origin "https://x-access-token:${GITHUB_TOKEN}@github.com/${OWNER}/${REPO}.git"

echo ">> Push para origin/${BRANCH}..."
git push -u origin "${BRANCH}"

if [[ -n "${VERCEL_TOKEN:-}" ]]; then
  echo ">> Deploy Vercel (produção)..."
  npx --yes vercel@latest deploy --prod --yes --token "$VERCEL_TOKEN" \
    --name "$REPO" \
    --env NEXT_PUBLIC_APP_URL="https://${REPO}.vercel.app"
  echo "Ajuste NEXT_PUBLIC_APP_URL no painel se o domínio for customizado."
else
  echo "VERCEL_TOKEN ausente — conclua import em vercel.com/new após o push."
fi

echo ">> Concluído: https://github.com/${OWNER}/${REPO}"