import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: "hsl(var(--card))",
        "card-foreground": "hsl(var(--card-foreground))",
        primary: "hsl(var(--primary))",
        "primary-foreground": "hsl(var(--primary-foreground))",
        muted: "hsl(var(--muted))",
        "muted-foreground": "hsl(var(--muted-foreground))",
        border: "hsl(var(--border))",
        destructive: "hsl(var(--destructive))",
        ring: "hsl(var(--ring))",
        accent: "hsl(var(--accent))",
        ink: "rgb(var(--ink-rgb) / <alpha-value>)",
        paper: "rgb(var(--paper-rgb) / <alpha-value>)",
        "paper-raised": "rgb(var(--paper-raised-rgb) / <alpha-value>)",
        stamp: {
          green: "rgb(var(--stamp-green-rgb) / <alpha-value>)",
          blue: "rgb(var(--stamp-blue-rgb) / <alpha-value>)",
          red: "rgb(var(--stamp-red-rgb) / <alpha-value>)",
          yellow: "rgb(var(--stamp-yellow-rgb) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ['"Space Grotesk"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "var(--radius)",
        sm: "var(--radius)",
      },
      boxShadow: {
        hard: "4px 4px 0 var(--ink)",
        "hard-sm": "3px 3px 0 var(--ink)",
        "hard-lg": "6px 6px 0 var(--ink)",
        "hard-accent": "4px 4px 0 hsl(var(--accent))",
      },
    },
  },
  plugins: [],
};

export default config;
