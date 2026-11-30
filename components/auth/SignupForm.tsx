"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { AuthBackdrop } from "@/components/auth/AuthBackdrop";
import { FormField, PasswordField } from "@/components/ui/magic/FormField";
import { MagicCard } from "@/components/ui/magic/MagicCard";
import { PrimaryCTA } from "@/components/ui/magic/PrimaryCTA";
import { resolveAuthEmail } from "@/lib/auth/phoneEmail";
import { useUserContext } from "@/components/providers/UserProvider";

export function SignupForm() {
  const { signUp } = useUserContext();
  const router = useRouter();
  const searchParams = useSearchParams();
  const refCode = useMemo(() => searchParams.get("ref")?.trim() ?? "", [searchParams]);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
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
      const email = resolveAuthEmail(phone);
      await signUp(email, password, name || undefined);
      setStatus("Conta criada. Abrindo o login.");
      router.push("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no cadastro");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthBackdrop visualCompareId="compare-signup">
      <MagicCard className="mt-2 w-full border-violet-300/10 bg-[#18102c]/95 px-4 py-5">
        <h1 className="text-center text-[22px] font-bold tracking-tight text-white">Criar conta</h1>
        <p className="mt-2 text-center text-sm text-violet-100/80">
          Leva menos de um minuto. A conta não movimenta saldo sozinha.
        </p>
        {refCode ? (
          <div className="mt-4 rounded-xl border border-cyan-400/40 bg-cyan-950/30 px-3 py-2 text-center text-xs text-cyan-100">
            Você foi indicado por um amigo (código {refCode.toUpperCase()}).
          </div>
        ) : null}
        <form onSubmit={onSubmit} aria-busy={loading}>
          <FormField label="Seu nome" value={name} onChange={(e) => setName(e.target.value)} />
          <FormField
            label="Telefone com DDD (ex: 11 99999-0000)"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <PasswordField
            label="Senha (mín. 6 caracteres)"
            minLength={6}
            autoComplete="new-password"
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
            <PrimaryCTA type="submit" disabled={loading} aria-busy={loading} className="!normal-case">
              {loading ? "Criando…" : "Criar conta grátis"}
            </PrimaryCTA>
          </div>
        </form>
        <p className="mt-4 text-center text-sm text-violet-200/60">
          Já tem conta?{" "}
          <Link href="/login" className="font-semibold text-cyan-300">
            Entrar
          </Link>
        </p>
      </MagicCard>
    </AuthBackdrop>
  );
}