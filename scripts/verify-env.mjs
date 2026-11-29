#!/usr/bin/env node

const requiredProd = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "VENOPAG_WEBHOOK_SECRET",
  "CRON_SECRET",
  "NEXT_PUBLIC_APP_URL",
];

const recommended = ["VENOPAG_API_KEY", "VENOPAG_BASE_URL", "ADMIN_EMAILS"];

const missingRequired = requiredProd.filter((k) => !process.env[k]);
const missingRecommended = recommended.filter((k) => !process.env[k]);

if (missingRequired.length) {
  console.error("Variáveis obrigatórias em produção ausentes:");
  missingRequired.forEach((k) => console.error(" -", k));
  process.exit(1);
}

if (missingRecommended.length) {
  console.warn("Variáveis recomendadas ausentes:");
  missingRecommended.forEach((k) => console.warn(" -", k));
}

console.log("Verificação de ambiente OK.");