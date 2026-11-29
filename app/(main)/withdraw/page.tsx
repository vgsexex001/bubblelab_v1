"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/shell/AppHeader";
import { WithdrawModal } from "@/components/ui/WithdrawModal";
import { centsToBRLDisplay, MIN_WITHDRAWAL_CENTS } from "@/lib/utils/paymentUtils";
import { useGameStore } from "@/stores/gameStore";
import { MagicCard } from "@/components/ui/magic/MagicCard";

export default function WithdrawPage() {
  const router = useRouter();
  const open = useGameStore((s) => s.isWithdrawOpen);
  const openWithdraw = useGameStore((s) => s.openWithdraw);
  const closeWithdraw = useGameStore((s) => s.closeWithdraw);
  const balance = useGameStore((s) => s.balanceCents);

  useEffect(() => {
    openWithdraw();
  }, [openWithdraw]);

  const onClose = () => {
    closeWithdraw();
    router.push("/play");
  };

  return (
    <>
      <AppHeader />
      <div className="px-4">
        <MagicCard className="mt-4">
          <p className="text-sm text-violet-200/80">Saldo disponível para saque</p>
          <p className="mt-1 text-2xl font-black text-magic-money">{centsToBRLDisplay(balance)}</p>
          <p className="mt-2 text-xs text-violet-300/50">
            Mínimo de saque: {centsToBRLDisplay(MIN_WITHDRAWAL_CENTS)}. Sem taxas ocultas nesta tela.
          </p>
        </MagicCard>
      </div>
      <WithdrawModal open={open} onClose={onClose} />
    </>
  );
}