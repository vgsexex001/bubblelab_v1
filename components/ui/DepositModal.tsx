"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DEPOSIT_PACKS,
  centsToBRLDisplay,
  type PaymentMethod,
} from "@/lib/utils/paymentUtils";
import { useGameStore } from "@/stores/gameStore";
import { useUserContext } from "@/components/providers/UserProvider";
import type { VenoPagPaymentResponse } from "@/lib/services/venopag";

interface DepositModalProps {
  open: boolean;
  onClose: () => void;
}

export function DepositModal({ open, onClose }: DepositModalProps) {
  const { isAuthenticated } = useUserContext();
  const setBalance = useGameStore((s) => s.setBalance);
  const balanceCents = useGameStore((s) => s.balanceCents);

  const [method, setMethod] = useState<PaymentMethod>("pix");
  const [packId, setPackId] = useState<string>("starter");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pixResult, setPixResult] = useState<VenoPagPaymentResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedPack = DEPOSIT_PACKS.find((p) => p.id === packId) ?? DEPOSIT_PACKS[0];

  const reset = useCallback(() => {
    setPixResult(null);
    setError(null);
    setCopied(false);
  }, []);

  const handleClose = () => {
    reset();
    onClose();
  };

  const submitDeposit = async () => {
    if (loading) return;
    if (!isAuthenticated) {
      setError("Entre na sua conta para depositar (login vincula a carteira).");
      return;
    }
    setLoading(true);
    setError(null);

    const optimistic = selectedPack.amountCents;
    setBalance(balanceCents + optimistic);

    try {
      const res = await fetch("/api/payments/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents: selectedPack.amountCents,
          method,
          packId: selectedPack.id,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setBalance(balanceCents);
        throw new Error(data.error ?? "Falha no depósito");
      }

      if (data.payment?.pix) {
        setPixResult(data.payment as VenoPagPaymentResponse);
      } else if (data.payment?.credit_card?.redirect_url) {
        window.location.href = data.payment.credit_card.redirect_url;
      } else if (data.payment?.wallet?.redirect_url) {
        window.location.href = data.payment.wallet.redirect_url;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro de rede");
    } finally {
      setLoading(false);
    }
  };

  const copyPix = async () => {
    const code = pixResult?.pix?.copy_paste;
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            role="dialog"
            aria-labelledby="deposit-title"
            className="w-full max-w-lg rounded-2xl border border-amber-500/40 bg-zinc-950 p-6 shadow-[0_0_60px_rgba(251,191,36,0.2)]"
            initial={{ scale: 0.92, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="deposit-title" className="text-xl font-bold text-amber-300">
              Depositar
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Pagamento via VenoPag · PIX, cartão ou carteira
            </p>

            {!pixResult && (
              <>
                <div className="mt-5 grid gap-3">
                  {DEPOSIT_PACKS.map((pack) => (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setPackId(pack.id)}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                        packId === pack.id
                          ? "border-amber-400 bg-amber-500/10"
                          : "border-zinc-700 bg-zinc-900/80 hover:border-zinc-500"
                      }`}
                    >
                      <div>
                        <div className="font-semibold text-white">{pack.label}</div>
                        {pack.badge && (
                          <span className="text-xs text-amber-400">{pack.badge}</span>
                        )}
                      </div>
                      <span className="text-lg font-bold text-emerald-400">
                        {centsToBRLDisplay(pack.amountCents)}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex gap-2">
                  {(["pix", "credit_card", "wallet"] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`flex-1 rounded-lg py-2 text-sm font-medium capitalize ${
                        method === m
                          ? "bg-purple-600 text-white"
                          : "bg-zinc-800 text-zinc-300"
                      }`}
                    >
                      {m === "credit_card" ? "Cartão" : m === "wallet" ? "Carteira" : "PIX"}
                    </button>
                  ))}
                </div>

                {error && (
                  <p className="mt-3 text-sm text-red-400" role="alert">
                    {error}
                    <span className="block text-zinc-400">
                      Falhou? Tente de novo com bônus de 10% na próxima tentativa.
                    </span>
                  </p>
                )}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    className="flex-1 rounded-xl border border-zinc-600 py-3 text-zinc-300"
                    onClick={handleClose}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={submitDeposit}
                    className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 font-bold text-black shadow-lg disabled:opacity-50"
                  >
                    {loading ? "Processando..." : "Pagar agora"}
                  </button>
                </div>
              </>
            )}

            {pixResult?.pix && (
              <div className="mt-5 space-y-4">
                <p className="text-sm text-emerald-400">PIX gerado — pague em até 30 min.</p>
                <pre className="max-h-24 overflow-auto rounded-lg bg-zinc-900 p-3 text-xs text-zinc-300">
                  {pixResult.pix.copy_paste}
                </pre>
                <button
                  type="button"
                  onClick={copyPix}
                  className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white"
                >
                  {copied ? "Copiado!" : "Copiar código PIX"}
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full text-sm text-zinc-500"
                >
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