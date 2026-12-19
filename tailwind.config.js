/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Deep-space backgrounds, darkest first
        space: {
          950: '#04050d',
          900: '#080a1a',
          800: '#0e1129',
          700: '#161a3a',
          600: '#22274f',
          500: '#343a6b',
        },
        // Violet nebula accent
        nebula: {
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#4c1d95',
        },
        // Starlight gold highlight
        star: {
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
        },
      },
      fontFamily: {
        sans: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Orbitron', '"Space Grotesk"', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 24px -4px rgba(139, 92, 246, 0.55)',
        'glow-star': '0 0 18px -4px rgba(252, 211, 77, 0.6)',
      },
    },
  },
  plugins: [],
}
