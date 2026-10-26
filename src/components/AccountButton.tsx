"use client";

import Link from "next/link";
import { LayoutDashboard, User } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useHydrated, useSession } from "@/lib/local-store";
import { href, paths } from "@/lib/paths";

export function AccountButton() {
  const { locale, dict } = useI18n();
  const [session] = useSession();
  const hydrated = useHydrated();

  const target = !hydrated || !session ? paths.login : session.role === "admin" ? paths.admin : paths.dashboard;
  const label =
    !hydrated || !session ? dict.common.login : session.role === "admin" ? dict.admin.title : dict.dashboard.title;
  const Icon = session ? LayoutDashboard : User;

  return (
    <Link
      href={href(locale, target)}
      className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink hover:bg-surface"
    >
      <Icon className="size-5" aria-hidden />
      <span className="hidden lg:inline">{label}</span>
      <span className="sr-only lg:hidden">{label}</span>
    </Link>
  );
}
