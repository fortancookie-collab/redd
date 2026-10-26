import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `404 · ${site.name}`,
};

// Se muestra para URLs que no existen (fuera de /es, /zh, /en, /pt).
export default function GlobalNotFound() {
  return (
    <html lang="es">
      <body className="grid min-h-screen place-items-center bg-surface p-6 text-center font-sans">
        <div>
          <p className="text-6xl font-black text-brand-500">404</p>
          <h1 className="mt-3 text-xl font-bold">Página no encontrada · 页面未找到 · Page not found</h1>
          <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-brand-500 px-6 font-semibold text-white">
            {site.name}
          </Link>
        </div>
      </body>
    </html>
  );
}
