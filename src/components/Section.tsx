import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Section({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: { label: string; href: string };
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`mx-auto max-w-7xl px-4 ${className}`}>
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-lg font-bold sm:text-xl">{title}</h2>
        {action && (
          <Link
            href={action.href}
            className="-my-2 flex min-h-11 shrink-0 items-center text-sm font-medium text-muted hover:text-brand-600"
          >
            {action.label}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
