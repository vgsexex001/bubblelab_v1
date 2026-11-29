import { centsToBRLDisplay } from "@/lib/utils/paymentUtils";

export function ValueChip({
  cents,
  selected,
  onClick,
}: {
  cents: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border px-2 py-3 text-sm font-bold transition active:scale-[0.97] ${
        selected
          ? "border-cyan-300/80 bg-cyan-400/20 text-white shadow-[0_0_16px_rgba(34,211,238,0.25)]"
          : "border-violet-400/20 bg-[#1a0a2e]/80 text-violet-100/90 hover:border-violet-300/40"
      }`}
    >
      {centsToBRLDisplay(cents).replace(",00", "")}
    </button>
  );
}