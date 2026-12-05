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
        background: "#FAFBFD",
        surface: "#FFFFFF",
        primary: {
          DEFAULT: "#253047",
          light: "#E5EEFA",
          hover: "#1a2233",
        },
        accent: {
          blue: "#E5EEFA",
          lavender: "#EEEAF8",
          mint: "#E7F1EA",
        },
        content: {
          primary: "#253047",
          secondary: "#788397",
          muted: "#9AA5B8",
        },
        border: {
          DEFAULT: "#E8ECF2",
          subtle: "#F1F4F9",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        soft: "0 2px 10px rgba(37, 48, 71, 0.04), 0 1px 3px rgba(37, 48, 71, 0.02)",
        "soft-md": "0 6px 20px rgba(37, 48, 71, 0.06), 0 2px 6px rgba(37, 48, 71, 0.03)",
        "soft-lg": "0 12px 30px rgba(37, 48, 71, 0.08), 0 4px 10px rgba(37, 48, 71, 0.04)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
