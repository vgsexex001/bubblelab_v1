"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { depositQuickCents } from "@/lib/design/tokens";
import {
  centsToBRLDisplay,
  type PaymentMethod,
} from "@/lib/utils/paymentUtils";
import { useUserContext } from "@/components/providers/UserProvider";
import type { VenoPagPaymentResponse } from "@/lib/services/venopag";
import { PrimaryCTA } from "@/components/ui/magic/PrimaryCTA";

const MIN_DEPOSIT_CENTS = 2000;

const BADGES: Record<number, { label: string; tone: string }> = {
  2000: { label: "INICIANTE", tone: "bg-amber-400 text-black" },
  3000: { label: "+ CHANCES", tone: "bg-emerald-400 text-black" },
  5000: { label: "BÔNUS", tone: "bg-red-400 text-black" },
  10000: { label: "BÔNUS", tone: "bg-fuchsia-400 text-black" },
  15000: { label: "BÔNUS", tone: "bg-amber-400 text-black" },
  20000: { label: "BÔNUS", tone: "bg-fuchsia-400 text-black" },
};

interface DepositModalProps {
  open: boolean;
  onClose: () => void;
  defaultAmountCents?: number;
}

export function DepositModal({ open, onClose, defaultAmountCents = 2000 }: DepositModalProps) {
  const { isAuthenticated } = useUserContext();

  const [amountCents, setAmountCents] = useState(defaultAmountCents);
  const [method] = useState<PaymentMethod>("pix");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pixResult, setPixResult] = useState<VenoPagPaymentResponse | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) setAmountCents(Math.max(defaultAmountCents, MIN_DEPOSIT_CENTS));
  }, [open, defaultAmountCents]);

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
    if (amountCents < MIN_DEPOSIT_CENTS) {
      setError(`Depósito mínimo: ${centsToBRLDisplay(MIN_DEPOSIT_CENTS)}`);
      return;
    }
    if (!isAuthenticated) {
      setError("Entre na sua conta para depositar com carteira vinculada.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/payments/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents,
          method,
          packId: "custom",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            role="dialog"
            aria-labelledby="deposit-title"
            data-visual="compare-deposit"
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-violet-400/20 bg-[#0f0a1c] shadow-magic sm:rounded-3xl"
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            exit={{ y: 40 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleClose}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#6b1530] text-lg text-white"
              aria-label="Fechar"
            >
              ✕
            </button>

            <div className="relative">
              <Image
                src="/assets/backgrounds/background-main.webp"
                unoptimized
                alt=""
                width={941}
                height={1672}
                className="h-32 w-full object-cover object-[center_20%]"
                priority
              />
              <p id="deposit-title" className="px-4 pb-2 pt-3 text-sm font-bold leading-snug text-white">
                Depósito via PIX. O saldo só entra depois da confirmação do pagamento.
              </p>
            </div>

            {!pixResult ? (
              <div className="space-y-3 px-3 pb-6 pt-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-violet-300/50">
                  Valor rápido
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {depositQuickCents.map((c) => {
                    const badge = BADGES[c];
                    const selected = amountCents === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAmountCents(c)}
                        className={`relative rounded-2xl border-2 px-1 pb-3 pt-4 transition ${
                          selected
                            ? "border-amber-300 bg-[#1f1535]/95 shadow-[0_0_16px_rgba(251,191,36,0.25)]"
                            : "border-amber-600/35 bg-[#120a20]/90"
                        }`}
                      >
                        {badge && (
                          <span
                            className={`absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[8px] font-black ${badge.tone}`}
                          >
                            {badge.label}
                          </span>
                        )}
                        <span className="block text-center text-base font-black text-white">
                          {centsToBRLDisplay(c)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <input
                  type="number"
                  min={MIN_DEPOSIT_CENTS / 100}
                  step="1"
                  value={amountCents / 100}
                  onChange={(e) => setAmountCents(Math.round(Number(e.target.value) * 100))}
                  placeholder="R$ Mínimo R$ 20,00"
                  className="w-full rounded-2xl border border-violet-400/25 bg-[#0a0614] px-4 py-3.5 text-white placeholder:text-violet-200/40"
                  aria-label="Valor do depósito em reais"
                />
                <p className="sr-only">Mínimo {centsToBRLDisplay(MIN_DEPOSIT_CENTS)}</p>

                <button type="button" className="text-sm text-pink-300/85">
                  🎟 Tenho um cupom
                </button>

                {error && (
                  <p className="text-sm text-red-400" role="alert">
                    {error}
                  </p>
                )}

                <PrimaryCTA disabled={loading} onClick={submitDeposit} className="!normal-case">
                  {loading ? "Gerando…" : "Gerar QR Code PIX"}
                </PrimaryCTA>
                <p className="text-center text-[10px] text-violet-300/45">
                  Depósito seguro via PIX — saldo creditado após confirmação real do pagamento.
                </p>
              </div>
            ) : (
              <div className="space-y-4 p-4 pb-8">
                <p className="text-sm text-magic-money">PIX gerado — pague para confirmar o saldo.</p>
                <pre className="max-h-28 overflow-auto rounded-2xl bg-black/50 p-3 text-xs text-violet-100/90">
                  {pixResult.pix?.copy_paste}
                </pre>
                <PrimaryCTA onClick={copyPix} className="!normal-case">
                  {copied ? "Copiado!" : "Copiar código PIX"}
                </PrimaryCTA>
                <button type="button" onClick={handleClose} className="w-full text-sm text-violet-400">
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