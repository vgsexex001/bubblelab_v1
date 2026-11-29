"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { DepositModal } from "@/components/ui/DepositModal";
import { WithdrawModal } from "@/components/ui/WithdrawModal";
import { LiveTicker } from "@/components/ui/LiveTicker";
import { centsToBRLDisplay, MIN_WITHDRAWAL_CENTS } from "@/lib/utils/paymentUtils";
import Link from "next/link";
import { useGameStore } from "@/stores/gameStore";
import { useUserContext } from "@/components/providers/UserProvider";

const GameEngineConnected = dynamic(
  () => import("@/components/GameEngine").then((m) => m.GameEngineConnected),
  { ssr: false, loading: () => <motion.div
  className="flex w-full flex-1 rounded-xl border border-neutral-600 bg-transparent" /> }
);

function BonusCountdown() {
  const [seconds, setSeconds] = useState(30 * 60);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <span className={`font-mono text-sm ${seconds < 300 ? "animate-pulse text-red-400" : "text-amber-300"}`}>
      Bônus expira em {mm}:{ss}
    </span>
  );
}

export default function GamePage() {
  const { user, profile, signOut, loading: authLoading } = useUserContext();
  const {
    balanceCents,
    level,
    levelProgressPercent,
    multiplier,
    isDepositOpen,
    isWithdrawOpen,
    showQuitModal,
    totalInvestedCents,
    openDeposit,
    closeDeposit,
    openWithdraw,
    closeWithdraw,
    setShowQuitModal,
    targetOutcome,
    gameId,
    applyProfile,
  } = useGameStore();

  useEffect(() => {
    if (profile) {
      applyProfile(profile);
    }
  }, [profile, applyProfile]);

  const gapToWithdraw = MIN_WITHDRAWAL_CENTS - balanceCents;

  return (
    <div className="flex min-h-screen flex-col bg-[#050508] text-white">
      <LiveTicker />

      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 px-4 py-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-zinc-500">Saldo</p>
          <p className="text-3xl font-black text-emerald-400">{centsToBRLDisplay(balanceCents)}</p>
          <p className="text-xs text-zinc-500">
            Investido: {centsToBRLDisplay(totalInvestedCents)} · Valor atual:{" "}
            {centsToBRLDisplay(balanceCents)}
          </p>
        </div>

        <div className="text-center">
          <p className="text-xs text-purple-400">Nível {level}</p>
          <div className="mt-1 h-2 w-40 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
              style={{ width: `${levelProgressPercent}%` }}
            />
          </div>
          <p className="mt-1 text-[10px] text-zinc-500">{levelProgressPercent}% até bônus R$ 50</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          {!authLoading && (
            <div className="text-right text-xs text-zinc-500">
              {user ? (
                <>
                  <span className="text-zinc-300">{profile?.username ?? user.email}</span>
                  {" · "}
                  <button type="button" onClick={() => signOut()} className="text-purple-400 underline">
                    Sair
                  </button>
                  {" · "}
                  <Link href="/admin" className="text-zinc-400 underline">
                    Admin
                  </Link>
                </>
              ) : (
                <Link href="/login" className="text-purple-400 underline">
                  Entrar / vincular carteira
                </Link>
              )}
            </div>
          )}
          <BonusCountdown />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={openWithdraw}
              className="rounded-full border border-emerald-500/50 px-5 py-2 text-sm font-semibold text-emerald-300"
            >
              Sacar
            </button>
            <motion.button
              type="button"
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              onClick={openDeposit}
              className="rounded-full bg-gradient-to-r from-amber-400 to-yellow-600 px-6 py-2 font-bold text-black shadow-[0_0_24px_rgba(251,191,36,0.5)]"
            >
              Depositar
            </motion.button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center gap-4 px-4 py-6 lg:flex-row lg:items-start lg:justify-center">
        <aside className="w-full max-w-xs space-y-4 lg:w-56">
          <div className="rounded-xl border border-orange-500/30 bg-zinc-900/60 p-4">
            <p className="text-xs text-orange-300">Heat · Multiplicador</p>
            <p className="text-4xl font-black text-orange-400">x{multiplier}</p>
          </div>
          <p className="text-xs text-zinc-500">
            Rodada: <span className="text-white">{gameId?.slice(0, 8) ?? "—"}</span>
            <br />
            Resultado (servidor):{" "}
            <span className="text-white">{targetOutcome}</span>
          </p>
          {gapToWithdraw > 0 && gapToWithdraw <= 100 && (
            <button
              type="button"
              onClick={openDeposit}
              className="w-full rounded-lg border border-red-500/50 bg-red-950/50 py-2 text-xs text-red-200"
            >
              Deposite {centsToBRLDisplay(gapToWithdraw)} para desbloquear saque
            </button>
          )}
        </aside>

        <GameEngineConnected />

        <aside className="w-full max-w-xs space-y-3 lg:w-56">
          <button
            type="button"
            className="w-full rounded-xl bg-purple-700 py-3 text-sm font-semibold"
          >
            Boost (50 créditos)
          </button>
          <button
            type="button"
            onClick={() => setShowQuitModal(true)}
            className="w-full text-sm text-zinc-500 underline"
          >
            Sair
          </button>
        </aside>
      </main>

      <DepositModal open={isDepositOpen} onClose={closeDeposit} />
      <WithdrawModal open={isWithdrawOpen} onClose={closeWithdraw} />

      {showQuitModal && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="max-w-md rounded-2xl border border-red-500/40 bg-zinc-950 p-6"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
          >
            <h3 className="text-lg font-bold text-red-300">Perder progresso?</h3>
            <p className="mt-2 text-zinc-300">
              Você está a {levelProgressPercent}% de um bônus de R$ 50. Tem certeza que deseja
              sair?
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowQuitModal(false)}
                className="flex-1 rounded-xl bg-emerald-600 py-2 font-semibold"
              >
                Continuar jogando
              </button>
              <button
                type="button"
                onClick={() => setShowQuitModal(false)}
                className="flex-1 rounded-xl border border-zinc-600 py-2 text-zinc-400"
              >
                Sair mesmo assim
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}