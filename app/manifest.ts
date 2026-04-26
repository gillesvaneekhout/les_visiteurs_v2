import type { MetadataRoute } from "next";

/**
 * PWA manifest. Next.js serves this at /manifest.webmanifest automatically.
 *
 * Icons come from app/icon.tsx and app/apple-icon.tsx — Next.js generates
 * /icon (192px) and /apple-icon (180px) endpoints from those files at build.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Le Grimoire de Montmirail",
    short_name: "Grimoire",
    description: "Apprends Les Visiteurs par cœur, mortecouille.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#14100B", // --gr-coal
    theme_color: "#14100B",
    lang: "fr",
    dir: "ltr",
    icons: [
      {
        src: "/icon",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
    categories: ["education", "games"],
  };
}
