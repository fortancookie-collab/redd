import Form from "next/form";
import { Search } from "lucide-react";
import type { Locale } from "@/config/site";
import { href, paths } from "@/lib/paths";

export function SearchBar({
  locale,
  placeholder,
  button,
  defaultValue,
}: {
  locale: Locale;
  placeholder: string;
  button: string;
  defaultValue?: string;
}) {
  return (
    <Form
      action={href(locale, paths.search)}
      role="search"
      className="flex h-11 w-full items-center rounded-full border-2 border-brand-500 bg-white pl-4 pr-1"
    >
      <Search className="size-5 shrink-0 text-muted" aria-hidden />
      <input
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-muted/80"
      />
      <button
        type="submit"
        className="h-8 shrink-0 rounded-full bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-semibold text-white hover:from-brand-600 hover:to-brand-500 sm:px-6"
      >
        {button}
      </button>
    </Form>
  );
}
