/** @type {import('tailwindcss').Config} */
const rgb = (name) => `rgb(var(${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: rgb('--c-ink'),
        muted: rgb('--c-muted'),
        base: rgb('--c-bg'),
        surface: rgb('--c-surface'),
        raised: rgb('--c-surface-2'),
        line: rgb('--c-line'),
        accent: rgb('--c-accent'),
        'accent-soft': rgb('--c-accent-soft'),
        success: rgb('--c-success'),
        warning: rgb('--c-warning'),
        danger: rgb('--c-danger'),
      },
      fontFamily: { sans: ['var(--font-ui)'], display: ['var(--font-display)'], latin: ['var(--font-latin)'] },
      borderRadius: { xl2: '18px' },
      boxShadow: { lux: 'var(--shadow)' },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(14px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        fade: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
      },
      animation: { rise: 'rise .6s cubic-bezier(.2,.7,.2,1) both', fade: 'fade .5s ease-out both' },
    },
  },
  plugins: [],
};
