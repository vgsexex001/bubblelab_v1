"use client";

const MOCK_WINS = [
  { name: "João", amount: 24000, country: "Brasil" },
  { name: "Maria", amount: 8900, country: "Brasil" },
  { name: "Pedro", amount: 51200, country: "Brasil" },
  { name: "Ana", amount: 1500, country: "Brasil" },
];

export function LiveTicker() {
  const items = [...MOCK_WINS, ...MOCK_WINS];

  return (
    <div className="relative overflow-hidden border-b border-purple-500/20 bg-black/40 py-2">
      <div className="ticker-track flex gap-12 whitespace-nowrap text-sm text-zinc-300">
        {items.map((w, i) => (
          <span key={`${w.name}-${i}`} className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <strong className="text-white">{w.name}</strong> de {w.country} ganhou{" "}
            <span className="font-bold text-emerald-400">
              {new Intl.NumberFormat("pt-BR", {
                style: "currency",
                currency: "BRL",
              }).format(w.amount / 100)}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}