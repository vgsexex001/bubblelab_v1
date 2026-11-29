"use client";

import Link from "next/link";
import { AppHeader } from "@/components/shell/AppHeader";
import { MagicCard } from "@/components/ui/magic/MagicCard";
import { useUserContext } from "@/components/providers/UserProvider";

export default function ProfilePage() {
  const { user, profile, signOut, loading } = useUserContext();

  return (
    <>
      <AppHeader />
      <div className="px-4">
        <MagicCard className="mt-4">
          <h1 className="text-lg font-bold">Perfil</h1>
          {loading ? (
            <p className="mt-2 text-sm text-violet-200/60">Carregando…</p>
          ) : user ? (
            <>
              <p className="mt-2 text-sm text-violet-100">{profile?.username ?? "Jogador"}</p>
              <p className="text-xs text-violet-300/50">{user.email}</p>
              <button
                type="button"
                onClick={() => signOut()}
                className="mt-6 w-full rounded-full border border-violet-400/30 py-3 text-sm"
              >
                Sair
              </button>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-violet-200/70">Entre para vincular carteira e saldo.</p>
              <Link href="/login" className="mt-4 block text-center text-cyan-300 underline">
                Entrar
              </Link>
            </>
          )}
        </MagicCard>
      </div>
    </>
  );
}