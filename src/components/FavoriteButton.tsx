"use client";

import { Heart } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useFavorites, useHydrated } from "@/lib/local-store";

export function FavoriteButton({
  productId,
  variant = "overlay",
}: {
  productId: string;
  variant?: "overlay" | "full";
}) {
  const { dict } = useI18n();
  const [favorites, setFavorites] = useFavorites();
  const hydrated = useHydrated();
  const active = hydrated && favorites.includes(productId);
  const label = active ? dict.common.removeFavorite : dict.common.addFavorite;

  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => (prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]));
  };

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={active}
        className={`flex h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-full border px-0 font-semibold transition sm:px-5 ${
          active ? "border-brand-500 bg-brand-50 text-brand-600" : "border-line bg-white text-ink hover:border-brand-200"
        }`}
      >
        <Heart className={`size-5 ${active ? "fill-brand-500 text-brand-500" : ""}`} aria-hidden />
        <span className="sr-only sm:not-sr-only">{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className="grid size-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105"
    >
      <Heart className={`size-[18px] ${active ? "fill-brand-500 text-brand-500" : "text-ink"}`} aria-hidden />
    </button>
  );
}
