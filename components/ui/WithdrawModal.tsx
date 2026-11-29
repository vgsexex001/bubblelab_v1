"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { centsToBRLDisplay, MIN_WITHDRAWAL_CENTS } from "@/lib/utils/paymentUtils";
import { useGameStore } from "@/stores/gameStore";
import { useUserContext } from "@/components/providers/UserProvider";
import { PrimaryCTA } from "@/components/ui/magic/PrimaryCTA";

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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-lg rounded-t-3xl border border-violet-400/25 bg-[#12061f] p-5 pb-8 shadow-magic sm:rounded-3xl"
            initial={{ y: 30 }}
            animate={{ y: 0 }}
            exit={{ y: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold text-white">Sacar via PIX</h2>
            <p className="mt-1 text-sm text-violet-200/70">
              Mínimo {centsToBRLDisplay(MIN_WITHDRAWAL_CENTS)} · valor debitado após aprovação
            </p>

            {eligibility?.isFirstWithdrawal && eligibility.canWithdraw && (
              <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-950/25 px-3 py-2 text-xs text-amber-100">
                Primeiro saque pode levar mais tempo para verificação de segurança.
              </p>
            )}

            {gap > 0 && gap <= 200 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openDeposit();
                }}
                className="mt-3 w-full rounded-xl border border-violet-400/30 bg-violet-950/40 py-2 text-sm text-violet-100"
              >
                Faltam {centsToBRLDisplay(gap)} para atingir o mínimo de saque
              </button>
            )}

            {eligibility && !eligibility.canWithdraw && eligibility.reason && (
              <p className="mt-3 text-sm text-red-400">{eligibility.reason}</p>
            )}

            {!success && (
              <>
                <label className="mt-4 block text-sm text-violet-100">
                  Valor do saque
                  <input
                    type="number"
                    min={MIN_WITHDRAWAL_CENTS}
                    value={amountCents}
                    onChange={(e) => setAmountCents(Number(e.target.value))}
                    className="mt-1 w-full rounded-2xl border border-violet-400/25 bg-black/40 px-4 py-3 text-white"
                  />
                </label>
                <p className="mt-1 text-xs text-violet-300/60">{centsToBRLDisplay(amountCents)}</p>

                <label className="mt-3 block text-sm text-violet-100">
                  Chave PIX
                  <input
                    type="text"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="CPF, e-mail, telefone ou aleatória"
                    className="mt-1 w-full rounded-2xl border border-violet-400/25 bg-black/40 px-4 py-3 text-white"
                  />
                </label>

                {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

                <div className="mt-6 flex gap-3">
                  <button type="button" onClick={onClose} className="flex-1 rounded-full border border-violet-400/30 py-3 text-sm">
                    Cancelar
                  </button>
                  <div className="flex-1">
                    <PrimaryCTA
                      disabled={loading || !eligibility?.canWithdraw}
                      onClick={submit}
                      className="!normal-case"
                    >
                      {loading ? "Enviando…" : "Confirmar saque"}
                    </PrimaryCTA>
                  </div>
                </div>
              </>
            )}

            {success && (
              <div className="mt-4">
                <p className="text-magic-money">{success}</p>
                <button type="button" onClick={onClose} className="mt-4 w-full rounded-full border border-violet-400/30 py-2 text-sm">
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