/**
 * Tailwind CSS configuration
 * Palette follows the design system described in the master prompt.
 */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#FAF9F6",
        secondaryBg: "#F5F2EC",
        card: "#FFFFFF",
        primaryText: "#292B2C",
        secondaryText: "#77736D",
        accent: "#879078",
        border: "#E9E8E3",
      },
      fontFamily: {
        sans: ["Manrope", "Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

