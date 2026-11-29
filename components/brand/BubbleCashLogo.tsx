import Link from "next/link";

interface BubbleCashLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "text-xl",
  md: "text-2xl",
  lg: "text-3xl",
};

export function BubbleCashLogo({ href = "/play", size = "md", className = "" }: BubbleCashLogoProps) {
  const inner = (
    <span
      className={`inline-flex items-center gap-1 font-black tracking-tight ${sizes[size]} ${className}`}
    >
      <span className="bg-gradient-to-br from-cyan-300 via-purple-300 to-amber-300 bg-clip-text text-transparent drop-shadow-sm">
        Bubble
      </span>
      <span className="bg-gradient-to-br from-amber-200 to-yellow-400 bg-clip-text text-transparent">
        Cash
      </span>
      <span className="ml-0.5 text-lg" aria-hidden>
        🫧
      </span>
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-magic-lilac rounded-lg">
        {inner}
      </Link>
    );
  }

  return inner;
}