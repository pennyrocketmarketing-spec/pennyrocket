import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blue: {
          DEFAULT: "#1450E0",
          dark: "#0E3BB8",
          deep: "#0A2F8A",
        },
        navy: {
          DEFAULT: "#00164D",
          ink: "#071033",
        },
        pale: "#EAF2FF",
        mist: "#F4F7FF",
        ink: "#15224B",
        mute: "#5C6B8A",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 20px 50px rgba(10, 22, 70, 0.08)",
        pill: "0 10px 30px rgba(10, 22, 70, 0.08)",
        blue: "0 10px 24px rgba(20, 80, 224, 0.28)",
      },
      borderRadius: {
        card: "28px",
        hero: "32px",
      },
    },
  },
  plugins: [],
};

export default config;
