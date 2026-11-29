"use client";

import { AppHeader } from "@/components/shell/AppHeader";
import { MagicCard } from "@/components/ui/magic/MagicCard";
import { useUserContext } from "@/components/providers/UserProvider";

export default function ReferPage() {
  const { profile, user } = useUserContext();
  const code = profile?.id?.slice(0, 12).toUpperCase() ?? "—";
  const link =
    typeof window !== "undefined" && user
      ? `${window.location.origin}/signup?ref=${code}`
      : `/signup?ref=${code}`;

  const copy = async () => {
    if (typeof navigator !== "undefined") {
      await navigator.clipboard.writeText(
        typeof window !== "undefined" ? `${window.location.origin}/signup?ref=${code}` : link
      );
    }
  };

  return (
    <>
      <AppHeader />
      <div className="px-4">
        <MagicCard className="mt-4">
          <h1 className="text-lg font-bold">Indicar amigos</h1>
          <p className="mt-2 text-sm text-violet-200/75">
            Compartilhe seu link. O código de indicação aparece no cadastro do convidado.
          </p>
          <div className="mt-4 rounded-2xl border border-cyan-400/30 bg-black/30 p-3 text-center font-mono text-sm text-cyan-200">
            {code}
          </div>
          <button
            type="button"
            onClick={copy}
            className="mt-4 w-full rounded-full bg-violet-600 py-3 text-sm font-semibold"
          >
            Copiar link
          </button>
        </MagicCard>
      </div>
    </>
  );
}