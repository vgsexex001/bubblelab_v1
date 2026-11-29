"use client";

import Image from "next/image";
import { useUiStore } from "@/stores/uiStore";

/** Barra promocional alinhada ao anexo visual (PWA opcional). */
export function PromoInstallBar() {
  const dismissed = useUiStore((s) => s.installBannerDismissed);
  const dismiss = useUiStore((s) => s.dismissInstallBanner);

  if (dismissed) return null;

  return (
    <div className="flex items-center gap-2 border-b border-violet-500/25 bg-[#14082a]/98 px-2 py-2 text-[11px] leading-snug text-white">
      <button
        type="button"
        onClick={dismiss}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3d1020] text-[10px] text-red-300"
        aria-label="Fechar"
      >
        ✕
      </button>
      <Image
        src="/assets/brand/icon-192.webp"
        alt=""
        width={34}
        height={34}
        className="shrink-0 rounded-lg"
      />
      <p className="min-w-0 flex-1">
        Baixe Nosso APP, Ganhe Super Prêmios! <span aria-hidden>💰</span>
      </p>
      <span className="shrink-0 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-1.5 text-[10px] font-bold text-white">
        ⬇ Instalar
      </span>
    </div>
  );
}