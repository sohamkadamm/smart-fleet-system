/** @type {import('tailwindcss').Config} */
// Design tokens: "highway signage". The stock slate/blue/purple scales are re-pointed so every
// existing page picks up the palette without touching its markup.
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Asphalt: warm road-surface charcoal (replaces blue-tinted slate)
        slate: {
          50: '#f6f6f4',
          100: '#ebebe8',
          200: '#d6d6d1',
          300: '#b7b7b0',
          400: '#95958d',
          500: '#7a7a72',
          600: '#57574f',
          700: '#3b3b37',
          800: '#282826',
          900: '#1c1c1a',
          950: '#131312',
        },
        // Signboard green: Indian NH direction boards (primary actions, active states)
        blue: {
          50: '#ecf8f1',
          100: '#d1efdd',
          200: '#a5dfbf',
          300: '#73c99c',
          400: '#45b07b',
          500: '#1d9461',
          600: '#0b7a4b',
          700: '#09633e',
          800: '#0a4f33',
          900: '#0a412b',
          950: '#042618',
        },
        // Expressway blue: AI / admin identity (replaces purple)
        purple: {
          50: '#eef4ff',
          100: '#dbe6fe',
          200: '#bfd3fe',
          300: '#93b4fd',
          400: '#6b93f5',
          500: '#4573e6',
          600: '#2f5ccf',
          700: '#1e56b5',
          800: '#1e4590',
          900: '#1e3b72',
          950: '#162546',
        },
        // Indian commercial number plate
        plate: {
          DEFAULT: '#f4c20d',
          ink: '#141414',
        },
      },
      fontFamily: {
        sans: ['Overpass', 'system-ui', 'Segoe UI', 'sans-serif'],
        mono: ['"Overpass Mono"', 'ui-monospace', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
