"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { href, paths } from "@/lib/paths";

export function StatCard({ label, value, Icon, hint }: { label: string; value: string; Icon: LucideIcon; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4">
      <div className="flex items-center gap-2 text-sm text-muted">
        <Icon className="size-4" aria-hidden />
        {label}
      </div>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string; Icon: LucideIcon }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="tablist" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0">
      {tabs.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={active === id}
          onClick={() => onChange(id)}
          className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition ${
            active === id ? "bg-ink text-white" : "bg-white text-ink hover:bg-line"
          }`}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}

export function StatusBadge({ tone, children }: { tone: "green" | "amber" | "red" | "gray"; children: React.ReactNode }) {
  const tones = {
    green: "bg-success/10 text-success-dark",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-700",
    gray: "bg-surface text-muted",
  };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

/** Mensaje cuando no hay sesión de la demo. */
export function LoginRequired({ message }: { message: string }) {
  const { locale, dict } = useI18n();
  return (
    <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center">
      <Lock className="mx-auto size-10 text-muted/60" aria-hidden />
      <p className="mt-3 text-muted">{message}</p>
      <Link
        href={href(locale, paths.login)}
        className="mt-5 inline-flex h-11 items-center rounded-full bg-brand-500 px-6 font-semibold text-white"
      >
        {dict.common.login}
      </Link>
    </div>
  );
}

export const inputClass =
  "mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100";
