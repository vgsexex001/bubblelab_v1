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
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
    ],
  };
}