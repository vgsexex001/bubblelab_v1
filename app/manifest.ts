import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bubble Cash",
    short_name: "BubbleCash",
    description: "Bubble shooter com carteira PIX",
    start_url: "/play",
    display: "standalone",
    background_color: "#0c0618",
    theme_color: "#7c3aed",
    orientation: "portrait",
    lang: "pt-BR",
    icons: [
      { src: "/assets/brand/icon-192.webp", sizes: "192x192", type: "image/webp" },
      { src: "/assets/brand/icon-512.webp", sizes: "512x512", type: "image/webp" },
    ],
  };
}