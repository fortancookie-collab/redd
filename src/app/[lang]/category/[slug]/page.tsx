import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocale } from "@/i18n/dictionaries";
import { tr } from "@/i18n/format";
import { getCategories, getCategory } from "@/lib/data";
import { href, paths } from "@/lib/paths";
import { CategoryIcon } from "@/components/CategoryIcon";
import { ProductResults, ResultsSkeleton } from "@/components/ProductResults";

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  return category ? { title: tr(category.name, await getLocale()) } : {};
}

export default function CategoryPage({ params, searchParams }: PageProps<"/[lang]/category/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-4">
      <Suspense
        fallback={
          <>
            <div className="h-11 w-56 animate-pulse rounded-2xl bg-white" />
            <ResultsSkeleton />
          </>
        }
      >
        <CategoryContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CategoryContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const locale = await getLocale();
  const category = await getCategory(slug);
  if (!category) notFound();

  return (
    <>
      <h1 className="flex items-center gap-3 text-xl font-bold sm:text-2xl">
        <span className="grid size-11 place-items-center rounded-2xl bg-brand-500 text-white">
          <CategoryIcon name={category.icon} className="size-6" />
        </span>
        {tr(category.name, locale)}
      </h1>
      <ProductResults searchParams={searchParams} basePath={href(locale, paths.category(slug))} fixedCategory={slug} />
    </>
  );
}
