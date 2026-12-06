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
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"]
      },
      // Escala tipográfica com entrelinha confortável: a Sora tem acentos altos (Ê, Ã) que
      // cortavam com as entrelinhas padrão de 1.0–1.1 nos tamanhos grandes
      fontSize: {
        xs: ["0.68rem", { lineHeight: "1rem" }],
        sm: ["0.78rem", { lineHeight: "1.2rem" }],
        base: ["0.875rem", { lineHeight: "1.35rem" }],
        lg: ["1rem", { lineHeight: "1.5rem" }],
        xl: ["1.125rem", { lineHeight: "1.6rem" }],
        "2xl": ["1.3rem", { lineHeight: "1.75rem" }],
        "3xl": ["1.6rem", { lineHeight: "2.05rem" }],
        "4xl": ["2.25rem", { lineHeight: "1.18" }],
        "5xl": ["3rem", { lineHeight: "1.15" }],
        "6xl": ["3.75rem", { lineHeight: "1.12" }]
      },
      lineHeight: {
        none: "1.1",
        tight: "1.2",
        snug: "1.35"
      },
      // font-black (900) pesava demais; 800 é o mais forte carregado da Sora
      fontWeight: {
        black: "800"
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
