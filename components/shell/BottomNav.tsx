"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { playSfx, resumeAudioContext } from "@/lib/audio/soundManager";
import { useUiStore } from "@/stores/uiStore";

const items: {
  href: string;
  label: string;
  icon: string;
  center?: boolean;
}[] = [
  { href: "/deposit", label: "Depositar", icon: "/assets/icons/nav/deposit.svg" },
  { href: "/withdraw", label: "Sacar", icon: "/assets/icons/nav/withdraw.svg" },
  { href: "/play", label: "Jogar", icon: "/assets/icons/nav/play.svg", center: true },
  { href: "/refer", label: "Indicar", icon: "/assets/icons/nav/refer.svg" },
  { href: "/profile", label: "Perfil", icon: "/assets/icons/nav/profile.svg" },
];

export function BottomNav() {
  const pathname = usePathname();
  const sfx = useUiStore((s) => s.sfxEnabled);

  const tap = () => {
    if (!sfx) return;
    resumeAudioContext();
    playSfx("tap");
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-violet-500/25 bg-[#0c0618]/96 pb-safe backdrop-blur-md"
      aria-label="Navegação principal"
    >
      <ul className="mx-auto flex max-w-lg items-end justify-between px-2 pt-2">
        {items.map((item) => {
          const active = pathname === item.href || (item.href === "/play" && pathname === "/game");
          if (item.center) {
            return (
              <li key={item.href} className="-mt-7 flex-1 text-center">
                <Link href={item.href} onClick={tap} className="inline-flex flex-col items-center gap-0.5">
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full border-2 ${
                      active
                        ? "border-violet-200/90 bg-gradient-to-b from-violet-400 to-fuchsia-800 shadow-magic"
                        : "border-violet-400/35 bg-violet-950/90"
                    }`}
                  >
                    <Image src={item.icon} alt="" width={40} height={40} />
                  </span>
                  <span className={`text-[11px] font-bold ${active ? "text-magic-gold" : "text-violet-200/70"}`}>
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          }
          return (
            <li key={item.href} className="flex-1 text-center">
              <Link
                href={item.href}
                onClick={tap}
                className={`inline-flex flex-col items-center gap-0.5 px-1 py-1 text-[10px] ${
                  active ? "text-magic-gold" : "text-violet-200/60"
                }`}
              >
                <Image src={item.icon} alt="" width={22} height={22} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}