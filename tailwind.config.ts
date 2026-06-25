import type { Config } from "tailwindcss";

export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Editorial cream / ivory canvas
        canvas: "#F4F1EA",
        paper: "#FBF9F4",
        ink: "#1A1714",
        muted: "#6B6356",
        line: "#E2DCD0",
        // Warm gold accent (highlights / selected state) — replaces the old red
        signal: {
          DEFAULT: "#B0894A",
          soft: "#C9A95F",
          dark: "#8A6B2E",
        },
        gold: "#B0894A",
        clay: "#8A7E6B",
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
