"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/shell/AppHeader";
import { DepositModal } from "@/components/ui/DepositModal";
import { useGameStore } from "@/stores/gameStore";

export default function DepositPage() {
  const router = useRouter();
  const open = useGameStore((s) => s.isDepositOpen);
  const openDeposit = useGameStore((s) => s.openDeposit);
  const closeDeposit = useGameStore((s) => s.closeDeposit);

  useEffect(() => {
    openDeposit();
  }, [openDeposit]);

  const onClose = () => {
    closeDeposit();
    router.push("/play");
  };

  return (
    <>
      <AppHeader />
      <div className="px-4 py-8 text-center text-sm text-violet-200/70">
        Depósito seguro via PIX (VenoPag).
      </div>
      <DepositModal open={open} onClose={onClose} />
    </>
  );
}