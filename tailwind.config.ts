import type { Config } from "tailwindcss";

/*
 * App palette "Stone + Teal".
 * Components use the `slate` (neutral) and `blue` / `indigo` (accent) class names;
 * those scales are remapped here so the whole UI changes from one place.
 * Status colours (rose, amber, emerald) keep Tailwind's defaults.
 */
const neutral = {
  50: "#fafaf9",
  100: "#f4f3f1",
  200: "#e7e5e2",
  300: "#d6d3cf",
  400: "#a8a29d",
  500: "#78726c",
  600: "#57534e",
  700: "#3f3b37",
  800: "#2a2725",
  900: "#1d1b1a",
  950: "#141312",
};

const accent = {
  50: "#effcf9",
  100: "#cbf5ec",
  200: "#98eadb",
  300: "#5dd6c5",
  400: "#2fbcab",
  500: "#16a091",
  600: "#0f8176",
  700: "#106860",
  800: "#12534e",
  900: "#134541",
  950: "#052927",
};

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: neutral,
        blue: accent,
        indigo: accent,
      },
    },
  },
  plugins: [],
};
export default config;
