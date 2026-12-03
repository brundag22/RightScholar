/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        ui: ['Inter', 'system-ui', 'sans-serif'],
        kannada: ['"Noto Sans Kannada"', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f2f5fb',
          100: '#e5ebf6',
          200: '#c7d5eb',
          300: '#9db4d8',
          400: '#6b8dc0',
          500: '#476ba5',
          600: '#31538a',
          700: '#29436f',
          800: '#24395c',
          900: '#152744',
          950: '#0b1b34',
        },
        indigo: {
          350: '#818cf8',
        },
        obsidian: '#0b1b34',
        panel: '#152744',
      },
      boxShadow: {
        glass: '0 10px 40px -18px rgba(15, 35, 75, 0.35)',
        card: '0 2px 4px rgba(15,35,75,.04), 0 12px 32px -18px rgba(15,35,75,.22)',
        glow: '0 0 0 1px rgba(99,102,241,.22), 0 18px 45px -20px rgba(79,70,229,.45)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.4s ease-out both',
        shimmer: 'shimmer 2.5s linear infinite',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
