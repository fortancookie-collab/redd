import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { href } from "@/lib/paths";

export default async function NotFound() {
  const locale = await getLocale();
  const dict = await getDictionary();
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="text-6xl font-black text-brand-500">404</p>
      <h1 className="mt-3 text-xl font-bold">{dict.notFound.title}</h1>
      <p className="mt-2 text-muted">{dict.notFound.text}</p>
      <Link
        href={href(locale)}
        className="mt-6 inline-flex h-11 items-center rounded-full bg-brand-500 px-6 font-semibold text-white hover:bg-brand-600"
      >
        {dict.notFound.back}
      </Link>
    </div>
  );
}
