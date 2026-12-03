import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // "lime" é a cor de destaque do app: troca entre verde e vermelho pelas variáveis CSS (data-tema)
        lime: Object.fromEntries([100, 200, 300, 400, 500].map((n) => [n, `rgb(var(--ac-${n}) / <alpha-value>)`]))
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "Helvetica Neue", "Arial"]
      },
      keyframes: {
        "slide-up": { from: { transform: "translateY(24px)", opacity: "0" }, to: { transform: "none", opacity: "1" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } }
      },
      animation: {
        "slide-up": "slide-up .25s ease-out",
        "fade-in": "fade-in .2s ease-out"
      }
    }
  },
  plugins: []
};

export default config;
