/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#092328', 900: '#06181C', 800: '#0B2B31', 700: '#123A42' },
        brand: { DEFAULT: '#1769E0', dark: '#0F51B5', light: '#E8F0FD' },
        surface: '#F5F7FA',
        line: '#E2E9EC',
        success: '#16A36A',
        warning: '#E6A23C',
        danger: '#DC3545',
      },
      fontFamily: { sans: ['Cairo', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'] },
      boxShadow: {
        card: '0 1px 2px rgba(9,35,40,.06), 0 12px 30px -18px rgba(9,35,40,.35)',
        lift: '0 18px 45px -22px rgba(9,35,40,.45)',
      },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        fade: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
      },
      animation: { rise: 'rise .5s ease-out both', fade: 'fade .4s ease-out both' },
    },
  },
  plugins: [],
};
