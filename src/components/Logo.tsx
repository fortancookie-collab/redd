import Image from "next/image";
import Link from "next/link";
import { site, type Locale } from "@/config/site";
import { href } from "@/lib/paths";

// "wordmark": solo REDD (encabezado, se lee bien en chico).
// "full": REDD + "Premium Technology" (pie de página).
const variants = {
  wordmark: { src: "redd-wordmark", width: 937, height: 167, className: "h-6 w-auto md:h-7" },
  full: { src: "redd-logo", width: 937, height: 246, className: "h-12 w-auto" },
};

export function Logo({
  locale,
  variant = "wordmark",
  light = false,
}: {
  locale: Locale;
  variant?: keyof typeof variants;
  light?: boolean;
}) {
  const v = variants[variant];
  return (
    <Link href={href(locale)} className="flex shrink-0 items-center" aria-label={site.name}>
      <Image
        src={`/brand/${v.src}${light ? "-white" : ""}.png`}
        alt={site.name}
        width={v.width}
        height={v.height}
        priority={variant === "wordmark"}
        className={v.className}
      />
    </Link>
  );
}
