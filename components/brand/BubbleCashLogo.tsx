import Image from "next/image";
import Link from "next/link";

interface BubbleCashLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg" | "hero";
  className?: string;
}

const heights = { sm: 30, md: 40, lg: 52, hero: 64 };

export function BubbleCashLogo({ href = "/play", size = "md", className = "" }: BubbleCashLogoProps) {
  const h = heights[size];
  const inner = (
    <Image
      src="/assets/brand/logo-bubble-cash.png"
      alt="Bubble Cash"
      width={1600}
      height={431}
      unoptimized
      priority
      className={`w-auto object-contain ${className}`}
      style={{ height: h, width: "auto" }}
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