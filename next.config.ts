import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Genera .next/standalone: una versión mínima para correr en el servidor (Docker / EasyPanel).
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Página 404 para URLs fuera de los idiomas (el layout raíz está en /[lang]).
    globalNotFound: true,
  },
  images: {
    // Fotos de ejemplo. Cuando conectemos Supabase, agregar aquí el dominio del Storage.
    // Sin "search" porque las fotos de Unsplash usan parámetros de recorte (?w=…&h=…).
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
