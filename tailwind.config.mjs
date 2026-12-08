/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2880D8',
          dark: '#0A2540',
          light: '#4A9BE8'
        },
        secondary: {
          DEFAULT: '#F8D808',
          light: '#FFE45C',
          dark: '#D9B900'
        },
        accent: {
          yellow: '#F8D808',
          gold: '#B8860B',
          blue: '#2880D8'
        },
        background: {
          base: '#F5F8FC',
          dark: '#0A2540'
        },
        surface: '#FFFFFF',
        text: {
          primary: '#10243E',
          secondary: '#5B6B7C'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        brand: '0 18px 45px -18px rgba(10, 37, 64, 0.35)'
      }
    }
  },
  plugins: []
}
