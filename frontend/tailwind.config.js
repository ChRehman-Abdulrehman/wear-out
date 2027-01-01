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
        mist: '#F4F4F1', // 60% off-white base surface
        paper: '#F4F4F1',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Oswald', 'Arial Narrow', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      // Type scale ratio 1.25, body 16px
      fontSize: {
        'wo-xs': ['0.8rem', { lineHeight: '1.25' }],
        'wo-sm': ['0.875rem', { lineHeight: '1.45' }],
        'wo-base': ['1rem', { lineHeight: '1.5' }],
        'wo-md': ['1.25rem', { lineHeight: '1.35' }],
        'wo-lg': ['1.5625rem', { lineHeight: '1.25' }],
        'wo-xl': ['1.9531rem', { lineHeight: '1.15' }],
        'wo-2xl': ['2.4414rem', { lineHeight: '1.1' }],
        'wo-3xl': ['3.0518rem', { lineHeight: '1.05' }],
      },
      // 8-point spacing grid helpers
      spacing: {
        'wo-1': '8px',
        'wo-2': '16px',
        'wo-3': '24px',
        'wo-4': '32px',
        'wo-6': '48px',
        'wo-8': '64px',
      },
      boxShadow: {
        gold: '0 0 0 1px rgba(255,31,31,0.35), 0 8px 30px rgba(255,31,31,0.12)',
        glow: '0 0 15px rgba(255,31,31,0.15)',
      },
    },
  },
  plugins: [],
};
