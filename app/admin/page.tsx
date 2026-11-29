"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { centsToBRLDisplay } from "@/lib/utils/paymentUtils";
import { useUserContext } from "@/components/providers/UserProvider";

interface Metrics {
  generatedAt: string;
  usersRegistered: number;
  dauProxy24h: number;
  totalDepositRevenueCents: number;
  avgDepositsPerDepositor: number;
  nearMissConversionRate: number;
  demo?: boolean;
  notes?: string;
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useUserContext();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [health, setHealth] = useState<{ status: string } | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    fetch("/api/admin/metrics")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Forbidden");
        setMetrics(data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Erro"));
  }, [authLoading, user]);

  return (
    <div className="min-h-screen bg-[#050508] px-6 py-10 text-white">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Admin · Analytics</h1>
          <Link href="/" className="text-sm text-purple-400 underline">
            Voltar ao jogo
          </Link>
        </div>

        {health && (
          <p className="mt-4 text-xs text-zinc-500">
            Sistema:{" "}
            <span className={health.status === "ok" ? "text-emerald-400" : "text-amber-400"}>
              {health.status}
            </span>
          </p>
        )}

        {authLoading && <p className="mt-8 text-zinc-400">Carregando...</p>}

        {error && (
          <p className="mt-8 rounded-lg border border-red-500/40 bg-red-950/40 p-4 text-red-200">
            {error === "Forbidden"
              ? "Acesso negado. Defina app_metadata.role=admin ou inclua seu e-mail em ADMIN_EMAILS."
              : error}
          </p>
        )}

        {metrics && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <MetricCard label="Usuários cadastrados" value={String(metrics.usersRegistered)} />
            <MetricCard label="DAU (proxy 24h)" value={String(metrics.dauProxy24h)} />
            <MetricCard
              label="Receita de depósitos"
              value={centsToBRLDisplay(metrics.totalDepositRevenueCents)}
            />
            <MetricCard
              label="Depósitos / depositante"
              value={String(metrics.avgDepositsPerDepositor)}
            />
            <MetricCard
              label="Conversão near-miss"
              value={`${(metrics.nearMissConversionRate * 100).toFixed(1)}%`}
            />
          </div>
        )}

        {metrics?.notes && (
          <p className="mt-6 text-sm text-zinc-500">{metrics.notes}</p>
        )}
        {metrics?.demo && (
          <p className="mt-2 text-sm text-amber-400">Modo demo — sem Supabase service role.</p>
        )}
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <p className="text-xs uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-emerald-400">{value}</p>
    </div>
  );
}