/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './build/index.html', './take/index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0F1419',
        asphalt: '#1B222B',
        paper: '#F7F5EF',
        line: '#FFD23F',
        lineDeep: '#C9A227',
        sky: '#7FB8D6',
        brand: 'rgb(var(--brand-rgb) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
