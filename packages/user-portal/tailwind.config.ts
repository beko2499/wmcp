import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // True black canvas + elevated surfaces
        ink: {
          DEFAULT: "#000000",
          50: "#0a0a0b",
          100: "#0e0e10",
          200: "#141417",
          300: "#1b1b1f",
          400: "#26262b",
        },
        // Neon brand gradient stops (from the logo)
        neon: {
          cyan: "#22e3d3",
          sky: "#34d0ff",
          lime: "#8af56a",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        xl: "0.75rem",
        "2xl": "1rem",
      },
      boxShadow: {
        "neon-sm": "0 0 12px rgba(34, 227, 211, 0.25)",
        neon: "0 0 24px rgba(34, 227, 211, 0.35)",
        "neon-lg": "0 0 48px rgba(34, 227, 211, 0.45)",
      },
      backgroundImage: {
        "neon-gradient":
          "linear-gradient(90deg, #22e3d3 0%, #34d0ff 45%, #8af56a 100%)",
        "neon-radial":
          "radial-gradient(60% 50% at 50% 0%, rgba(34,227,211,0.12) 0%, rgba(0,0,0,0) 70%)",
        grid: "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { opacity: "1", filter: "brightness(1)" },
          "50%": { opacity: "0.75", filter: "brightness(1.25)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "draw-x": {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
        pop: {
          from: { opacity: "0", transform: "scale(0.6)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "pulse-glow": "pulse-glow 2.5s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        "fade-up": "fade-up 0.6s ease-out both",
        "draw-x": "draw-x 0.8s ease-out both",
        pop: "pop 0.5s cubic-bezier(0.34,1.56,0.64,1) both",
      },
    },
  },
  plugins: [],
};

export default config;
