import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Info } from "lucide-react";
import "../globals.css";
import { locales, site } from "@/config/site";
import { I18nProvider } from "@/i18n/client";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/format";
import { getRates } from "@/lib/rates";
import { BottomNav } from "@/components/BottomNav";
import { CurrencyProvider } from "@/components/Currency";
import { CategoryNav } from "@/components/CategoryNav";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return {
    metadataBase: new URL(site.url),
    title: { default: fmt(dict.meta.title), template: `%s · ${site.name}` },
    description: dict.meta.description,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])) },
  };
}

export const viewport: Viewport = {
  themeColor: "#ff5000",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const dict = await getDictionary();
  const rates = await getRates();

  return (
    // suppressHydrationWarning: algunas extensiones (antivirus, traductores) agregan atributos a <html>/<body>.
    <html lang={locale} className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <I18nProvider locale={locale} dict={dict}>
          <CurrencyProvider rates={rates}>
            <div className="bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900">
              <Info className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
              <strong>{dict.common.demo}:</strong> {dict.common.demoBanner}
            </div>
            <Header />
            <CategoryNav />
            <main className="pb-safe flex-1">{children}</main>
            <Footer />
            <BottomNav />
          </CurrencyProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
