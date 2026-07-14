/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        base: {
          950: '#0a0a0f',
          900: '#0f0f17',
          850: '#13131d',
          800: '#181824',
          700: '#22222f',
          600: '#2e2e3d',
        },
        accent: {
          emerald: '#10e39c',
          cyan: '#22d3ee',
          purple: '#a855f7',
          amber: '#f5b93f',
          rose: '#fb5878',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(16, 227, 156, 0.35)',
        glowPurple: '0 0 40px -10px rgba(168, 85, 247, 0.35)',
        card: '0 8px 30px rgba(0,0,0,0.35)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.35s ease-out',
        'scale-in': 'scaleIn 0.25s ease-out',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        slideUp: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        scaleIn: { '0%': { opacity: 0, transform: 'scale(0.92)' }, '100%': { opacity: 1, transform: 'scale(1)' } },
      },
    },
  },
  plugins: [],
};
