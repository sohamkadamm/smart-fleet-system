/** @type {import('tailwindcss').Config} */
// Design tokens: "graphite & lime" control room (after herasymenkox.com, adapted for data screens). The stock slate/blue/purple scales are re-pointed so every
// existing page picks up the palette without touching its markup.
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Off-white text instead of pure white: easier on a black screen
        white: '#ecece6',
        // Graphite: near-black page (950) and panels (900) up to off-white text (100)
        slate: {
          50: '#f6f6f2',
          100: '#ecece6',
          200: '#deded7',
          300: '#c4c4bc',
          400: '#9a9a92',
          500: '#71716a',
          600: '#4a4a45',
          700: '#2e2e2b',
          800: '#1f1f1d',
          900: '#121212',
          950: '#0b0b0b',
        },
        // Lime: the single accent (active state, primary action, routes, key figures)
        blue: {
          50: '#f6faeb',
          100: '#ecf4d6',
          200: '#e0edc0',
          300: '#d7e9b0',
          400: '#cee49f',
          500: '#d9eab3',
          600: '#cee49f',
          700: '#a9c277',
          800: '#7f9455',
          900: '#4f5c35',
          950: '#0b0b0b',
        },
        // Success: a muted sage, distinct from the lime accent
        emerald: {
          100: '#dff1e2', 200: '#bfe3c5', 300: '#9fd4a8', 400: '#86c792', 500: '#6db57b',
          600: '#4f9a5e', 700: '#3c7a49', 800: '#2c5a36', 900: '#1d3c24', 950: '#102116',
        },
        // Secondary (replaces purple): steel blue
        purple: {
          100: '#dbe8f5', 200: '#b8d1ea', 300: '#93b8dd', 400: '#7aa7d6', 500: '#5b8fc7',
          600: '#4576ad', 700: '#355d8a', 800: '#264465', 900: '#182c42', 950: '#0d1825',
        },
        // Indian road sign green (login hero only)
        sign: '#0b7a4b',
        plate: {
          DEFAULT: '#f4c20d',
          ink: '#141414',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'sans-serif'],
        display: ['"Inter Tight"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Consolas', 'monospace'],
      },
      // Hairline panels with near-square corners; pills and dots stay round
      borderRadius: {
        sm: '2px', DEFAULT: '2px', md: '2px', lg: '3px', xl: '3px', '2xl': '4px', '3xl': '4px',
      },
    },
  },
  plugins: [],
}
