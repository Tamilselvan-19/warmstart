/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}', './shared/**/*.ts'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#14110F',
          900: '#1C1814',
          800: '#2A241D',
          700: '#3B332A',
          600: '#574C40',
          500: '#746758',
          400: '#968876',
          300: '#BFB3A3',
          200: '#DCD2C4',
          100: '#EDE6DA',
          50: '#F7F2E9',
        },
        paper: '#F6F1E7',
        surface: '#FFFDF8',
        line: '#E4DACB',
        accent: {
          DEFAULT: '#E94E2B',
          dark: '#CE3E1D',
          soft: '#FBE3DA',
          ink: '#7A2410',
        },
        sage: {
          DEFAULT: '#2F6B4F',
          dark: '#22513C',
          soft: '#DDEBE1',
        },
        gold: {
          DEFAULT: '#A97712',
          soft: '#F4E8C8',
        },
        sky: {
          DEFAULT: '#3E6E8E',
          soft: '#DEEAF1',
        },
      },
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Instrument Serif', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,17,15,0.04), 0 12px 32px -20px rgba(20,17,15,0.18)',
        lift: '0 2px 4px rgba(20,17,15,0.05), 0 24px 48px -24px rgba(20,17,15,0.28)',
        ring: '0 0 0 1px rgba(20,17,15,0.06)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      animation: {
        'fade-up': 'fadeUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fadeIn 0.35s ease both',
        'scale-in': 'scaleIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in': 'slideIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pulse-soft': 'pulseSoft 2.4s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
    },
  },
  plugins: [],
};
