/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Premium palette (streetwear)
        ink: '#2B2B2B', // Charcoal Grey — primary bg / text
        charcoal: '#2B2B2B',
        coal: '#1f1f1f',
        smoke: '#333333',
        signal: {
          DEFAULT: '#FF1F1F', // Signal Red — accent
          dark: '#CC0000',
        },
        silver: '#E8E8E8',
        gold: {
          // kept name for compatibility: gold === Signal Red accent
          DEFAULT: '#FF1F1F',
          light: '#CC0000',
          dark: '#CC0000',
        },
        bronze: '#a9743b',
        sand: '#d8c7a8',
        tan: '#c9b18a',
        bone: '#f3ece0',
        mist: '#E8E8E8', // Moonlit Silver — secondary bg / sections
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Oswald', 'Arial Narrow', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 0 1px rgba(255,31,31,0.35), 0 8px 30px rgba(255,31,31,0.12)',
        glow: '0 0 15px rgba(255,31,31,0.15)',
      },
    },
  },
  plugins: [],
};
