import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        dome: {
          bg: "#050506",
          surface: "#0D0D10",
          surface2: "#16161A",
          border: "#26262B",
          steel: "#D4D4D8",
          muted: "#A1A1AA",
          ember: "#E51911",
          emberBright: "#FF291F",
          turf: "#5BA32B",
          turfDark: "#3F6A1B",
        },
      },
      fontFamily: {
        display: ["var(--font-anton)", "Impact", "sans-serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
