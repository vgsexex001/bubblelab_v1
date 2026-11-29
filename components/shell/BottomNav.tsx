"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items: {
  href: string;
  label: string;
  icon: string;
  center?: boolean;
}[] = [
  { href: "/deposit", label: "Depositar", icon: "💳" },
  { href: "/withdraw", label: "Sacar", icon: "📤" },
  { href: "/play", label: "Jogar", icon: "play", center: true },
  { href: "/refer", label: "Indicar", icon: "👥" },
  { href: "/profile", label: "Perfil", icon: "👤" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-violet-500/20 bg-[#0c0618]/95 pb-safe backdrop-blur-md"
      aria-label="Navegação principal"
    >
      <ul className="mx-auto flex max-w-lg items-end justify-between px-2 pt-2">
        {items.map((item) => {
          const active = pathname === item.href || (item.href === "/play" && pathname === "/game");
          if (item.center) {
            return (
              <li key={item.href} className="-mt-6 flex-1 text-center">
                <Link
                  href={item.href}
                  className="inline-flex flex-col items-center gap-0.5"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full border-2 ${
                      active
                        ? "border-violet-300/80 bg-gradient-to-b from-violet-500 to-fuchsia-700 shadow-magic"
                        : "border-violet-400/40 bg-violet-900/80"
                    }`}
                  >
                    <span className="text-2xl" aria-hidden>
                      🫧
                    </span>
                  </span>
                  <span
                    className={`text-[11px] font-bold ${active ? "text-magic-gold" : "text-violet-200/70"}`}
                  >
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
                className={`inline-flex flex-col items-center gap-0.5 px-1 py-1 text-[10px] ${
                  active ? "text-magic-gold" : "text-violet-200/60"
                }`}
              >
                <span className="text-lg" aria-hidden>
                  {item.icon}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}