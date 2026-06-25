import type { Config } from "tailwindcss";

export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Black & white scheme — matches the monochrome 3D map
        canvas: "#F1F1EF",
        paper: "#FFFFFF",
        ink: "#141414",
        muted: "#6E6E6E",
        line: "#E6E6E6",
        // Warm gold accent (highlights / selected state) — the single accent
        signal: {
          DEFAULT: "#B0894A",
          soft: "#C9A95F",
          dark: "#8A6B2E",
        },
        gold: "#B0894A",
        clay: "#9B9B9B",
      },
      fontFamily: {
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        label: "0.18em",
      },
      boxShadow: {
        card: "0 18px 50px -18px rgba(26,23,20,0.35)",
        pin: "0 6px 18px -4px rgba(26,23,20,0.5)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pin-pulse": {
          "0%": { boxShadow: "0 0 0 0 rgba(176,137,74,0.45)" },
          "70%": { boxShadow: "0 0 0 14px rgba(176,137,74,0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(176,137,74,0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.22,1,0.36,1) both",
        "pin-pulse": "pin-pulse 2.4s ease-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
