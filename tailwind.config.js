/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Pretendard', 'sans-serif'],
        serif: ['"Noto Serif KR"', 'serif'],
        display: ['"Cinzel"', '"Cormorant Garamond"', 'serif'],
      },
      colors: {
        obsidian: {
          950: '#05070E',
          900: '#090C18',
          850: '#0D1224',
          800: '#131A33',
        },
        gold: {
          100: '#FDF7E2',
          200: '#F6E5B3',
          300: '#E5C675',
          400: '#CFA849',
          500: '#A9832A',
          600: '#7C5D18',
        }
      },
      animation: {
        'twinkle': 'twinkle 5s ease-in-out infinite',
        'slow-spin': 'spin 48s linear infinite',
        'fade-up': 'fadeUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
      keyframes: {
        twinkle: {
          '0%, 100%': { opacity: '0.2' },
          '50%': { opacity: '0.85' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [],
}
