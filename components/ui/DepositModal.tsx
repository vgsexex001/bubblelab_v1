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

const BADGES: Record<number, string> = {
  2000: "INICIANTE",
  3000: "+ CHANCES",
  5000: "BÔNUS",
  10000: "BÔNUS",
  15000: "BÔNUS",
  20000: "BÔNUS",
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            role="dialog"
            aria-labelledby="deposit-title"
            data-visual="compare-deposit"
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-violet-400/25 bg-[#12061f] shadow-magic sm:rounded-3xl"
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            exit={{ y: 40 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-white/20 sm:hidden" />
            <button
              type="button"
              onClick={handleClose}
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-fuchsia-900/80 text-white"
              aria-label="Fechar"
            >
              ✕
            </button>

            <div className="relative overflow-hidden rounded-t-3xl sm:rounded-t-3xl">
              <Image
                src="/assets/ui/deposit-banner.webp"
                alt=""
                width={800}
                height={200}
                className="h-32 w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12061f] via-[#12061f]/40 to-transparent" />
              <div className="absolute bottom-3 left-4 right-14">
                <p id="deposit-title" className="text-sm font-black leading-tight text-amber-100">
                  Quanto maior seu depósito, maiores suas chances
                </p>
                <p className="mt-1 text-[10px] text-violet-100/80">
                  Depósito seguro · PIX · saldo creditado após confirmação real do pagamento
                </p>
              </div>
            </div>

            {!pixResult ? (
              <div className="space-y-4 p-4 pb-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-violet-300/60">Valor rápido</p>
                <div className="grid grid-cols-3 gap-2">
                  {depositQuickCents.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAmountCents(c)}
                      className={`rounded-2xl border px-2 py-3 transition ${
                        amountCents === c
                          ? "border-amber-300/80 bg-amber-400/10"
                          : "border-amber-400/25 bg-black/30"
                      }`}
                    >
                      {BADGES[c] && (
                        <span className="mb-1 block text-[9px] font-bold text-emerald-300">{BADGES[c]}</span>
                      )}
                      <span className="text-base font-bold text-white">{centsToBRLDisplay(c)}</span>
                    </button>
                  ))}
                </div>

                <input
                  type="number"
                  min={MIN_DEPOSIT_CENTS / 100}
                  step="1"
                  value={amountCents / 100}
                  onChange={(e) => setAmountCents(Math.round(Number(e.target.value) * 100))}
                  className="w-full rounded-2xl border border-violet-400/20 bg-black/40 px-4 py-3 text-white"
                  aria-label="Valor do depósito em reais"
                />
                <p className="text-xs text-violet-300/50">Mínimo {centsToBRLDisplay(MIN_DEPOSIT_CENTS)}</p>

                <button type="button" className="text-sm text-pink-300/80">
                  🎟 Tenho um cupom (em breve)
                </button>

                {error && (
                  <p className="text-sm text-red-400" role="alert">
                    {error}
                  </p>
                )}

                <PrimaryCTA disabled={loading} onClick={submitDeposit} className="!normal-case">
                  {loading ? "Gerando…" : "Gerar QR Code PIX"}
                </PrimaryCTA>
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