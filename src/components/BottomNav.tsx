"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, House, LayoutGrid, Store, User } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useHydrated, useSession } from "@/lib/local-store";
import { href, paths } from "@/lib/paths";

/** Barra inferior tipo app, solo en celulares. */
export function BottomNav() {
  const { locale, dict } = useI18n();
  const pathname = usePathname();
  const [session] = useSession();
  const hydrated = useHydrated();
  const accountPath =
    hydrated && session ? (session.role === "admin" ? paths.admin : paths.dashboard) : paths.login;

  const items = [
    { path: paths.home, label: dict.common.home, Icon: House },
    { path: paths.categories, label: dict.common.categories, Icon: LayoutGrid },
    { path: paths.stores, label: dict.common.stores, Icon: Store },
    { path: paths.favorites, label: dict.common.favorites, Icon: Heart },
    { path: accountPath, label: dict.common.account, Icon: User },
  ];

  const current = pathname.replace(/^\/[^/]+/, "") || "/";

  return (
    <nav
      aria-label={dict.common.home}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map(({ path, label, Icon }) => {
          const active = path === "/" ? current === "/" : current.startsWith(path);
          return (
            <li key={label}>
              <Link
                href={href(locale, path)}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium max-[359px]:text-[10px] ${
                  active ? "text-brand-500" : "text-muted"
                }`}
              >
                <Icon className="size-6" aria-hidden strokeWidth={active ? 2.4 : 1.8} />
                <span className="max-w-full truncate px-1">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
