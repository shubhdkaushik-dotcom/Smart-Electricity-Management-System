/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        vice: {
          pink: '#FF1381',
          magenta: '#FF007F',
          cyan: '#00F0FF',
          blue: '#0084FF',
          purple: '#9B51E0',
          darkpurple: '#130C2E',
          sunset: '#FF5E00',
          amber: '#FFAA00',
          dark: '#080811',
          card: '#0E0D1B',
          cardBorder: '#27223D'
        }
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Cabinet Grotesk"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      },
      boxShadow: {
        'neon-pink': '0 0 25px -5px rgba(255, 19, 129, 0.5)',
        'neon-cyan': '0 0 25px -5px rgba(0, 240, 255, 0.5)',
        'neon-sunset': '0 0 25px -5px rgba(255, 94, 0, 0.5)',
        'gta-card': '0 10px 30px -10px rgba(0, 0, 0, 0.8), 0 0 1px 1px rgba(255, 19, 129, 0.15)',
      },
      backgroundImage: {
        'gta-gradient': 'linear-gradient(135deg, #FF1381 0%, #FF5E00 50%, #00F0FF 100%)',
        'vice-gradient': 'linear-gradient(180deg, rgba(255, 19, 129, 0.15) 0%, rgba(0, 240, 255, 0.05) 100%)',
        'grid-pattern': 'radial-gradient(rgba(255, 19, 129, 0.1) 1px, transparent 1px)'
      }
    },
  },
  plugins: [],
}
