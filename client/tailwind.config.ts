import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F2F4F3",
        ink: "#14212B",
        slate: "#5B6B77",
        line: "#D5DCE0",
        accent: { DEFAULT: "#0B6E99", dark: "#095878" },
        danger: "#B42318",
        done: "#2F7D5B",
        warn: "#B26A00",
      },
      fontFamily: { sans: ["var(--font-figtree)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
