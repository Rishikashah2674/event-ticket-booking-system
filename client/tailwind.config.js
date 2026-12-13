/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // EventPass palette
        night: '#10101B', // primary background
        ink: '#19192A', // secondary background
        card: '#202034', // cards
        line: '#2E2E48', // soft borders
        brand: {
          DEFAULT: '#8057FF', // electric purple
          600: '#6D45F0',
          700: '#5B36D6',
        },
        coral: {
          DEFAULT: '#FF5277', // coral pink
          600: '#F23A63',
        },
        lavender: '#BBA7FF', // highlight
        snow: '#F8F7FC', // main text
        muted: '#A5A2B5', // secondary text
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #8057FF 0%, #FF5277 100%)',
        'brand-gradient-soft':
          'linear-gradient(135deg, rgba(128,87,255,0.18) 0%, rgba(255,82,119,0.12) 100%)',
      },
      boxShadow: {
        glow: '0 10px 40px -10px rgba(128, 87, 255, 0.55)',
        'glow-coral': '0 10px 40px -12px rgba(255, 82, 119, 0.55)',
        card: '0 8px 30px -12px rgba(0, 0, 0, 0.6)',
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        'fade-up': 'fade-up 0.5s ease-out both',
      },
    },
  },
  plugins: [],
};
