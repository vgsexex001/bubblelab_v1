"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { centsToBRLDisplay, MIN_WITHDRAWAL_CENTS } from "@/lib/utils/paymentUtils";
import { useGameStore } from "@/stores/gameStore";
import { useUserContext } from "@/components/providers/UserProvider";

interface Eligibility {
  canWithdraw: boolean;
  reason?: string;
  balanceCents: number;
  gapToMinCents: number;
  isFirstWithdrawal: boolean;
  withdrawalsFrozen: boolean;
}

interface WithdrawModalProps {
  open: boolean;
  onClose: () => void;
}

export function WithdrawModal({ open, onClose }: WithdrawModalProps) {
  const { isAuthenticated, refreshProfile } = useUserContext();
  const setBalance = useGameStore((s) => s.setBalance);
  const openDeposit = useGameStore((s) => s.openDeposit);

  const [eligibility, setEligibility] = useState<Eligibility | null>(null);
  const [amountCents, setAmountCents] = useState(MIN_WITHDRAWAL_CENTS);
  const [pixKey, setPixKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadEligibility = useCallback(async () => {
    if (!isAuthenticated) return;
    const res = await fetch("/api/withdrawals");
    const data = await res.json();
    if (res.ok) {
      setEligibility(data);
      if (data.balanceCents >= MIN_WITHDRAWAL_CENTS) {
        setAmountCents(data.balanceCents);
      }
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (open) {
      setError(null);
      setSuccess(null);
      loadEligibility();
    }
  }, [open, loadEligibility]);

  const submit = async () => {
    if (loading) return;
    if (!isAuthenticated) {
      setError("Entre na conta para sacar.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents, pixKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Falha");
      setSuccess(data.message ?? "Saque solicitado.");
      if (typeof data.balanceCents === "number") {
        setBalance(data.balanceCents);
      }
      await refreshProfile();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro de rede");
    } finally {
      setLoading(false);
    }
  };

  const gap = eligibility?.gapToMinCents ?? 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-lg rounded-2xl border border-emerald-500/30 bg-zinc-950 p-6"
            initial={{ scale: 0.92, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold text-emerald-300">Sacar</h2>
            <p className="mt-1 text-sm text-zinc-400">PIX via VenoPag · mínimo {centsToBRLDisplay(MIN_WITHDRAWAL_CENTS)}</p>

            {eligibility?.isFirstWithdrawal && eligibility.canWithdraw && (
              <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
                Primeiro saque passa por verificação de segurança (prazo estimado maior).
              </p>
            )}

            {gap > 0 && gap <= 200 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openDeposit();
                }}
                className="mt-3 w-full rounded-lg border border-red-500/40 bg-red-950/40 py-2 text-sm text-red-200"
              >
                Deposite {centsToBRLDisplay(gap)} para desbloquear saque
              </button>
            )}

            {eligibility && !eligibility.canWithdraw && eligibility.reason && (
              <p className="mt-3 text-sm text-red-400">{eligibility.reason}</p>
            )}

            {!success && (
              <>
                <label className="mt-4 block text-sm text-zinc-300">
                  Valor (centavos)
                  <input
                    type="number"
                    min={MIN_WITHDRAWAL_CENTS}
                    value={amountCents}
                    onChange={(e) => setAmountCents(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2"
                  />
                </label>
                <p className="mt-1 text-xs text-zinc-500">{centsToBRLDisplay(amountCents)}</p>

                <label className="mt-3 block text-sm text-zinc-300">
                  Chave PIX
                  <input
                    type="text"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="CPF, e-mail, telefone ou aleatória"
                    className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2"
                  />
                </label>

                {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

                <div className="mt-6 flex gap-3">
                  <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-zinc-600 py-3">
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={loading || !eligibility?.canWithdraw}
                    onClick={submit}
                    className="flex-1 rounded-xl bg-emerald-600 py-3 font-semibold disabled:opacity-40"
                  >
                    {loading ? "Enviando..." : "Sacar agora"}
                  </button>
                </div>
              </>
            )}

            {success && (
              <div className="mt-4">
                <p className="text-emerald-400">{success}</p>
                <button type="button" onClick={onClose} className="mt-4 w-full rounded-xl bg-zinc-800 py-2 text-sm">
                  Fechar
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}