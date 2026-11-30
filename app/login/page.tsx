"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AuthBackdrop } from "@/components/auth/AuthBackdrop";
import { FormField, PasswordField } from "@/components/ui/magic/FormField";
import { MagicCard } from "@/components/ui/magic/MagicCard";
import { PrimaryCTA } from "@/components/ui/magic/PrimaryCTA";
import { resolveAuthEmail } from "@/lib/auth/phoneEmail";
import { useUserContext } from "@/components/providers/UserProvider";

export default function LoginPage() {
  const { signIn } = useUserContext();
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setStatus(null);
    try {
      await signIn(resolveAuthEmail(identifier), password);
      setStatus("Acesso confirmado. Abrindo o lobby.");
      router.push("/play");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthBackdrop visualCompareId="compare-login">
      <MagicCard className="mt-2 w-full border-violet-300/10 bg-[#18102c]/95 px-4 py-5">
        <h1 className="text-center text-[22px] font-bold tracking-tight text-white">Bem-vindo de volta</h1>
        <p className="mt-2 text-center text-sm text-violet-100/80">
          Entre para continuar no Bubble Cash.
        </p>
        <form onSubmit={onSubmit} aria-busy={loading}>
          <FormField
            label="Telefone com DDD (ex: 11 99999-0000)"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
          <PasswordField
            label="Sua senha"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && (
            <p className="mt-3 text-sm font-semibold text-red-200" role="alert">
              {error}
            </p>
          )}
          {status && (
            <p className="mt-3 text-sm font-semibold text-emerald-200" role="status">
              {status}
            </p>
          )}
          <div className="mt-6">
            <PrimaryCTA type="submit" disabled={loading} aria-busy={loading} variant="purple" className="!normal-case">
              {loading ? "Entrando…" : "Entrar"}
            </PrimaryCTA>
          </div>
        </form>
        <p className="mt-4 text-center text-sm text-violet-200/60">
          Ainda não tem conta?{" "}
          <Link href="/signup" className="font-semibold text-cyan-300">
            Cadastre-se grátis
          </Link>
        </p>
      </MagicCard>
    </AuthBackdrop>
  );
}