/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#0B0F19",       // Obsidan deep dark base
        surface: "#111827",          // Dark grey surfaces
        "surface-container": "#1F2937", // Slate gray panels
        "surface-container-high": "#374151",
        primary: "#6366F1",          // Indigo Accent
        secondary: "#06B6D4",        // Electric Cyan Accent
        outline: "#4B5563",
        "outline-variant": "#374151",
        "on-surface": "#F3F4F6",     // Off-white readable text
        "on-surface-variant": "#9CA3AF", // Dim text
        // Difficulty Semantic Colors
        easy: "#10B981",             // Emerald
        medium: "#F59E0B",           // Amber
        hard: "#F43F5E"              // Rose
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular"]
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        md: "0.375rem",
        lg: "0.5rem",
        xl: "0.75rem",
        "2xl": "1rem",
        full: "9999px"
      }
    },
  },
  plugins: [],
}
