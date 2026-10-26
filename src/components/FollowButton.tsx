"use client";

import { Check, Plus } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useFollowed, useHydrated } from "@/lib/local-store";

export function FollowButton({ storeId, size = "md" }: { storeId: string; size?: "sm" | "md" }) {
  const { dict } = useI18n();
  const [followed, setFollowed] = useFollowed();
  const hydrated = useHydrated();
  const active = hydrated && followed.includes(storeId);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setFollowed((prev) => (prev.includes(storeId) ? prev.filter((id) => id !== storeId) : [...prev, storeId]));
      }}
      aria-pressed={active}
      className={`flex shrink-0 items-center justify-center gap-1 rounded-full font-semibold transition ${
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm"
      } ${active ? "bg-surface text-muted" : "bg-brand-500 text-white hover:bg-brand-600"}`}
    >
      {active ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
      {active ? dict.common.following : dict.common.follow}
    </button>
  );
}
