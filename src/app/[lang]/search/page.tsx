import type { Metadata } from "next";
import { Suspense } from "react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { href, paths } from "@/lib/paths";
import { ProductResults, ResultsSkeleton } from "@/components/ProductResults";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.search.title };
}

export default async function SearchPage({ searchParams }: PageProps<"/[lang]/search">) {
  const locale = await getLocale();
  return (
    <div className="mx-auto max-w-7xl px-4 py-4">
      <Suspense fallback={<ResultsSkeleton />}>
        <ProductResults searchParams={searchParams} basePath={href(locale, paths.search)} />
      </Suspense>
    </div>
  );
}
