/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: '#5B67F1',
        secondary: '#8B5CF6',
        surface: '#FFFFFF',
        background: '#F8FAFC',
        ink: '#172033',
        muted: '#64748B',
        borderSoft: '#E8EDF4',
      },
      boxShadow: {
        soft: '0 1px 3px rgba(15, 23, 42, 0.04), 0 8px 24px rgba(15, 23, 42, 0.03)',
        card: '0 2px 10px rgba(23, 32, 51, 0.04)',
      },
    },
  },
  plugins: [],
};
