"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useUiStore } from "@/stores/uiStore";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function TopInstallBanner() {
  const pathname = usePathname();
  const dismissed = useUiStore((s) => s.installBannerDismissed);
  const dismiss = useUiStore((s) => s.dismissInstallBanner);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (pathname === "/play" || dismissed || !visible || !deferred) return null;

  const install = async () => {
    await deferred.prompt();
    await deferred.userChoice;
    setVisible(false);
    dismiss();
  };

  return (
    <div className="flex items-center gap-2 border-b border-violet-500/20 bg-[#1a0a2e]/95 px-3 py-2 text-xs text-violet-100">
      <button
        type="button"
        onClick={dismiss}
        className="rounded-full p-1 text-violet-300 hover:bg-white/5"
        aria-label="Fechar aviso de instalação"
      >
        ✕
      </button>
      <Image src="/assets/brand/icon-192.webp" alt="" width={32} height={32} className="rounded-lg object-cover" />
      <p className="flex-1 leading-snug">
        Baixe nosso app e jogue em tela cheia com atalho na tela inicial.
      </p>
      <button
        type="button"
        onClick={install}
        className="shrink-0 rounded-full bg-violet-600 px-3 py-1.5 font-semibold text-white"
      >
        Instalar
      </button>
    </div>
  );
}