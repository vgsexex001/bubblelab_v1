import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        magic: {
          night: "#0c0618",
          card: "#1c0c34",
          lilac: "#c4b5fd",
          violet: "#7c3aed",
          cta: "#39ff14",
          money: "#4ade80",
          gold: "#f5d547",
        },
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        magic: "0 0 40px rgba(124, 58, 237, 0.2)",
        cta: "0 0 28px rgba(57, 255, 20, 0.35)",
      },
      animation: {
        float: "float-bubble 4s ease-in-out infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;