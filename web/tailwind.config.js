/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF8F5', blush: '#F3DDE3', rose: '#C98297', sage: '#A8B8A0', forest: '#40594A',
        lav: '#E8E2F4', ink: '#292D32', mute: '#777B80', amber: '#E8AE55', sos: '#C94747',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], display: ['"Fraunces"', 'Georgia', 'serif'] },
      borderRadius: { card: '20px' },
      boxShadow: { soft: '0 1px 2px rgba(41,45,50,.04), 0 8px 24px -12px rgba(64,89,74,.18)' },
    },
  },
  plugins: [],
}
