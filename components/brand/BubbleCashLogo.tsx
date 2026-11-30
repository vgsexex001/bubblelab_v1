import Image from "next/image";
import Link from "next/link";

interface BubbleCashLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg" | "hero";
  className?: string;
}

const heights = { sm: 32, md: 40, lg: 48, hero: 72 };
const widthFactor = 4.4;

export function BubbleCashLogo({ href = "/play", size = "md", className = "" }: BubbleCashLogoProps) {
  const h = heights[size];
  const w = Math.round(h * widthFactor);
  const inner = (
    <Image
      src="/assets/brand/logo.svg"
      alt="Bubble Cash"
      width={w}
      height={h}
      unoptimized
      className={`h-auto w-auto object-contain ${className}`}
      style={{ width: w, height: h }}
      priority
    />
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-magic-lilac rounded-lg"
      >
        {inner}
      </Link>
    );
  }
  return inner;
}