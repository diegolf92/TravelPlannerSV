import Image from "next/image";

type LogoProps = {
  variant?: "full" | "compact" | "tagline" | "stacked";
  className?: string;
};

export function Logo({ variant = "full", className }: LogoProps) {
  if (variant === "compact") {
    return (
      <Image
        src="/brand/kai-isotipo-lime.png"
        alt="Kai"
        width={2250}
        height={2250}
        className={`h-8 w-auto object-contain ${className ?? ""}`}
        priority
      />
    );
  }

  if (variant === "tagline") {
    return (
      <Image
        src="/brand/kai-logo-horizontal-tagline-lime.png"
        alt="Kai — AI guided by real locals"
        width={2250}
        height={426}
        className={`h-10 w-auto object-contain ${className ?? ""}`}
        priority
      />
    );
  }

  if (variant === "stacked") {
    return (
      <Image
        src="/brand/kai-logo-stacked-tagline-lime.png"
        alt="Kai — AI guided by real locals"
        width={2250}
        height={1411}
        className={`h-28 w-auto object-contain ${className ?? ""}`}
        priority
      />
    );
  }

  return (
    <Image
      src="/brand/kai-logo-horizontal-lime.png"
      alt="Kai"
      width={2250}
      height={1159}
      className={`h-9 w-auto object-contain ${className ?? ""}`}
      priority
    />
  );
}
