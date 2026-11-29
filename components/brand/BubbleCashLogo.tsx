import Image from "next/image";
import Link from "next/link";

interface BubbleCashLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg" | "hero";
  className?: string;
}

const heights = { sm: 28, md: 36, lg: 44, hero: 76 };

export function BubbleCashLogo({ href = "/play", size = "md", className = "" }: BubbleCashLogoProps) {
  const h = heights[size];
  const inner = (
    <Image
      src="/assets/brand/logo.svg"
      alt="Bubble Cash"
      width={Math.round(h * 4.2)}
      height={h}
      className={className}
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