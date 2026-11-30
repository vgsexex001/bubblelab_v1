"use client";

import Image from "next/image";
import { useEffect } from "react";
import { PromoInstallBar } from "@/components/shell/PromoInstallBar";
import { SoundSettings } from "@/components/shell/SoundSettings";
import { useUserContext } from "@/components/providers/UserProvider";
import { MagicCard } from "@/components/ui/magic/MagicCard";
import { ValueChip } from "@/components/ui/magic/ValueChip";
import { PrimaryCTA } from "@/components/ui/magic/PrimaryCTA";
import { DepositModal } from "@/components/ui/DepositModal";
import { entryValuesCents } from "@/lib/design/tokens";
import { centsToBRLDisplay } from "@/lib/utils/paymentUtils";
import { useGameStore } from "@/stores/gameStore";
import { useUiStore } from "@/stores/uiStore";
import { useRouter } from "next/navigation";

export default function PlayPage() {
  const router = useRouter();
  const openDeposit = useGameStore((s) => s.openDeposit);
  const isDepositOpen = useGameStore((s) => s.isDepositOpen);
  const closeDeposit = useGameStore((s) => s.closeDeposit);
  const entryStakeCents = useUiStore((s) => s.entryStakeCents);
  const setEntryStakeCents = useUiStore((s) => s.setEntryStakeCents);

  useEffect(() => {
    useGameStore.getState().closeDeposit();
  }, []);

  const minRewardCents = entryStakeCents * 10;

  return (
    <>
      <div data-visual="compare-play" className="relative min-h-[calc(100dvh-5.5rem)] overflow-hidden bg-[#140828]">
        <Image
          src="/assets/backgrounds/background-main.webp"
          alt=""
          fill
          priority
          unoptimized
          className="object-cover object-top"
        />
        <div className="absolute inset-0 bg-[#12061f]/45" aria-hidden />
        <div className="relative flex h-full flex-col">
          <PromoInstallBar />
          <PlayHeader />

          <div className="flex min-h-0 flex-1 flex-col px-2.5 pb-2">
            <PlayHeroBanner />

            <MagicCard className="mt-1.5 flex min-h-0 flex-1 flex-col border-violet-300/20 bg-[#1a1033]/92 px-3 py-2">
              <p className="text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-200/55">
                Valor de entrada
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {entryValuesCents.map((c) => (
                  <ValueChip
                    key={c}
                    cents={c}
                    selected={entryStakeCents === c}
                    onClick={() => setEntryStakeCents(c)}
                    className="rounded-xl py-2 text-[13px]"
                  />
                ))}
              </div>
              <div className="mt-1.5 rounded-xl border border-violet-400/25 bg-[#0c0618]/80 px-3 py-2 text-center text-sm font-semibold text-white">
                {entryStakeCents % 100 === 0
                  ? `R$ ${entryStakeCents / 100}`
                  : centsToBRLDisplay(entryStakeCents)}
              </div>
              <div className="mt-1.5 rounded-2xl border border-cyan-400/50 bg-[#0a1520]/90 px-3 py-2 text-center">
                <p className="text-xs text-white/90">Recompensa mínima</p>
                <p className="text-xl font-black text-magic-gold">
                  {centsToBRLDisplay(minRewardCents)}
                </p>
                <p className="sr-only">
                  Valor ilustrativo da meta — não é garantia de ganho.
                </p>
                <p className="mt-1 text-[9px] leading-tight text-violet-300/45" aria-hidden>
                  Valor ilustrativo da meta — não é garantia de ganho.
                </p>
              </div>
              <div className="mt-auto pt-2">
                <PrimaryCTA onClick={openDeposit} className="!normal-case py-3 text-[15px] tracking-normal">
                  Depositar para jogar
                </PrimaryCTA>
              </div>
            </MagicCard>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => router.push("/game?tutorial=1")}
        className="mx-4 mb-2 mt-2 w-[calc(100%-2rem)] rounded-full border border-violet-400/30 py-3 text-sm font-semibold text-violet-100"
      >
        Treinar grátis
      </button>

      <DepositModal open={isDepositOpen} onClose={closeDeposit} defaultAmountCents={entryStakeCents} />
    </>
  );
}

function PlayHeader() {
  const balanceCents = useGameStore((s) => s.balanceCents);
  const { profile, user } = useUserContext();
  const initial =
    profile?.username?.[0]?.toUpperCase() ?? user?.email?.[0]?.toUpperCase() ?? "T";

  return (
    <header className="flex items-center gap-2 px-2.5 py-1">
      <Image
        src="/assets/brand/logo-bubble-cash.png"
        alt="Bubble Cash"
        width={1600}
        height={431}
        priority
        unoptimized
        className="h-8 w-auto max-w-[46vw] object-contain object-left"
      />
      <div className="ml-auto text-right leading-none">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-violet-100/55">Saldo</p>
        <p className="text-base font-black text-[#39ff14] drop-shadow-[0_0_8px_rgba(57,255,20,0.45)]">
          {centsToBRLDisplay(balanceCents)}
        </p>
      </div>
      <SoundSettings />
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-bold text-white"
        title={profile?.username ?? user?.email ?? "Conta"}
      >
        {initial}
      </div>
    </header>
  );
}

function PlayHeroBanner() {
  return (
    <div className="relative h-[148px] overflow-hidden rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
      <Image
        src="/assets/ui/hero-main.webp"
        alt=""
        width={1672}
        height={941}
        priority
        unoptimized
        className="h-full w-full object-cover object-[center_40%]"
      />
      <p className="absolute bottom-3 left-4 right-4 text-base font-black leading-tight text-white drop-shadow">
        Estoure as bolhas e ganhe
      </p>
    </div>
  );
}