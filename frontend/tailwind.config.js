/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#181716",
        porcelain: "#f7f3ec",
        amberglass: "#b78345",
        moss: "#60715d",
        rosewood: "#7b4b51",
      },
    },
  },
  plugins: [],
};
