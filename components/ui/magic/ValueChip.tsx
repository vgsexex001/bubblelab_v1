import { centsToBRLDisplay } from "@/lib/utils/paymentUtils";

export function ValueChip({
  cents,
  selected,
  onClick,
  className = "",
}: {
  cents: number;
  selected: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border px-2 py-3 text-sm font-bold transition active:scale-[0.97] ${className} ${
        selected
          ? "border-cyan-200/90 bg-[#b8e8f8] text-[#0c0618] shadow-[0_0_14px_rgba(34,211,238,0.35)]"
          : "border-violet-400/25 bg-[#1a1030]/90 text-white/95 hover:border-violet-300/45"
      }`}
    >
      {(() => {
        const n = cents / 100;
        return Number.isInteger(n) ? `R$${n}` : centsToBRLDisplay(cents);
      })()}
    </button>
  );
}