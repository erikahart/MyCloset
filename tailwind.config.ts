import type { Config } from "tailwindcss";

// My Closet brand system — aubergine ink, blush rose accent, sage for donate,
// sky for weather. Change colors here and they update everywhere.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#241C26", soft: "#3E3442", muted: "#75697A" },
        paper: { DEFAULT: "#FBF8F5", raised: "#FFFFFF", sunk: "#F3EDE8" },
        line: { DEFAULT: "#ECE4DE", strong: "#DDD2CA" },
        rose: { DEFAULT: "#C9667F", deep: "#A2475F", tint: "#F8E6EA" },
        sage: { DEFAULT: "#5E7F63", tint: "#E7EFE6" },
        sky: { DEFAULT: "#4C7FA8", tint: "#E4EEF6" },
        ember: { DEFAULT: "#B4412A", tint: "#F9E4DE" },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      borderRadius: { xl2: "1.125rem" },
      boxShadow: {
        card: "0 1px 2px rgba(36,28,38,0.04), 0 8px 24px -12px rgba(36,28,38,0.14)",
      },
    },
  },
  plugins: [],
};
export default config;
