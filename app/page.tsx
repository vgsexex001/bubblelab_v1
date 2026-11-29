import Image from "next/image";
import Link from "next/link";
import { BubbleCashLogo } from "@/components/brand/BubbleCashLogo";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen text-white">
      <Image src="/assets/backgrounds/forest-auth.webp" alt="" fill className="object-cover" priority />
      <div className="absolute inset-0 bg-[#0c0618]/70" />
      <div className="relative">
      <header className="flex items-center justify-between px-4 py-4">
        <BubbleCashLogo href="/" size="sm" />
        <div className="flex gap-2">
          <Link
            href="/login"
            className="rounded-full border border-violet-400/40 px-4 py-2 text-sm font-semibold text-violet-100"
          >
            Entrar
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Criar conta
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pb-16 pt-6">
        <h1 className="text-center text-3xl font-black uppercase leading-tight tracking-tight">
          Estoure as bolhas <span className="text-magic-gold">e ganhe</span>
        </h1>
        <p className="mt-3 text-center text-sm text-violet-200/70">
          Jogo casual premium no celular. Treino grátis, depósito via PIX quando quiser jogar valendo.
        </p>

        <div className="glass-card glow-border relative mt-8 overflow-hidden rounded-3xl">
          <Image
            src="/assets/ui/hero-play-banner.webp"
            alt="Bubble shooter mágico"
            width={800}
            height={480}
            className="h-72 w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c0618] via-transparent to-transparent" />
          <div className="absolute bottom-4 left-4 right-4">
            <p className="text-lg font-bold">Bubble Shooter mágico</p>
            <HeroProgressBar />
          </div>
        </div>

        <div className="mt-8">
          <Link
            href="/game?tutorial=1"
            className="cta-glow block w-full rounded-full bg-magic-cta py-3.5 text-center text-sm font-extrabold uppercase tracking-wide text-black"
          >
            Jogar grátis
          </Link>
          <p className="mt-4 text-center text-sm text-violet-200/60">
            Já tem conta?{" "}
            <Link href="/login" className="font-semibold text-cyan-300">
              Entrar
            </Link>
          </p>
        </div>

        <section className="mt-12">
          <h2 className="text-center text-sm font-bold uppercase tracking-widest text-violet-300/80">
            Como jogar
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-violet-100/80">
            <li className="glass-card rounded-2xl p-4">Mire, arraste e solte para disparar.</li>
            <li className="glass-card rounded-2xl p-4">Una 3 ou mais bolhas da mesma cor.</li>
            <li className="glass-card rounded-2xl p-4">Use bombas e evite pedras soltas.</li>
          </ul>
        </section>

        <footer className="mt-16 border-t border-violet-500/20 pt-6 text-center text-xs text-violet-300/50">
          <BubbleCashLogo href="/" size="sm" className="justify-center" />
          <p className="mt-3">Jogue com responsabilidade. +18. Valores e saques seguem regras da plataforma.</p>
        </footer>
      </main>
      </div>
    </div>
  );
}

function HeroProgressBar() {
  return (
    <div className="h-2 w-3/4 overflow-hidden rounded-full bg-black/30">
      <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-violet-400 to-emerald-400" />
    </div>
  );
}