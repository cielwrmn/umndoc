module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          yellow: "#FFD700",
          dark: "#1a1a1a"
        }
      }
    },
  },
  plugins: [require('daisyui')],
}
